import express, { Request, Response } from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { config } from './config';
import logger from './config/logger';
import { restServices, wsServices, ServiceEntry, WsServiceEntry } from './config/service-registry';
import {
  authenticateToken,
  createServiceProxy,
  gatewayErrorHandler,
  notFound,
  defaultLimiter,
  authLimiter,
  WebSocketProxyManager,
} from './middleware';
import { healthCheck, livenessProbe } from './routes/health';

/* ------------------------------------------------------------------ */
/*  Express App Setup                                                  */
/* ------------------------------------------------------------------ */

const app = express();
const server = createServer(app);

// Trust proxy (for rate limiter IP detection behind reverse proxy)
app.set('trust proxy', 1);

/* ------------------------------------------------------------------ */
/*  Global Middleware                                                   */
/* ------------------------------------------------------------------ */

// Security headers
app.use(helmet({
  // Relax CSP for dev; tighten in production
  contentSecurityPolicy: config.nodeEnv === 'production' ? undefined : false,
}));

// CORS
app.use(cors({
  origin: config.corsOrigin === '*'
    ? true
    : config.corsOrigin.split(',').map((o) => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'x-user-id',
    'x-user-role',
  ],
}));

// Cookie parser (for token-in-cookie flows)
app.use(cookieParser());

// HTTP request logging
app.use(
  morgan('short', {
    stream: { write: (msg: string) => logger.http(msg.trim()) },
    skip: (req) => req.url === '/health/live',
  }),
);

// Default rate limiter on all routes
app.use(defaultLimiter);

/* ------------------------------------------------------------------ */
/*  Health Routes (no auth required)                                   */
/* ------------------------------------------------------------------ */

app.get('/health', healthCheck);
app.get('/health/live', livenessProbe);

/* ------------------------------------------------------------------ */
/*  REST Proxy Routes                                                  */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Webhook Routes (no auth — must be before service proxy loop)       */
/* ------------------------------------------------------------------ */

// Razorpay webhook needs raw body & no JWT
const paymentWebhookService = restServices.find((s) => s.name === 'payment-service');
if (paymentWebhookService) {
  const webhookProxy = createServiceProxy(paymentWebhookService);
  app.use('/api/payments/webhook', webhookProxy);
  logger.info('  Webhook route: /api/payments/webhook → payment-service (no auth)');
}

// Internal notification endpoints (service-to-service, no user auth)
const notifService = restServices.find((s) => s.name === 'notification-service');
if (notifService) {
  const notifInternalProxy = createServiceProxy(notifService);
  app.use('/api/notifications/send', notifInternalProxy);
  app.use('/api/notifications/send-bulk', notifInternalProxy);
  app.use('/api/notifications/email', notifInternalProxy);
  logger.info('  Internal route: /api/notifications/send|send-bulk|email → notification-service (no auth)');
}

/* ------------------------------------------------------------------ */
/*  REST Proxy Routes                                                  */
/* ------------------------------------------------------------------ */

for (const service of restServices) {
  const middlewares: any[] = [];

  // Apply stricter rate limiter to auth routes
  if (service.name === 'auth-service') {
    middlewares.push(authLimiter);
  }

  // Apply JWT authentication if service requires it
  if (service.requiresAuth) {
    middlewares.push(authenticateToken);
  }

  // Create the reverse proxy for this service
  const proxy = createServiceProxy(service);

  logger.info(`  REST route: ${service.prefix}/* → ${service.url}  [auth: ${service.requiresAuth}]`);

  // NOTE: http-proxy-middleware must receive the raw body for non-GET requests.
  // We DON'T use express.json() globally — instead we only parse body for proxy
  // so that the proxy can forward the raw stream. But for auth middleware (JWT),
  // we need parsed body on some routes. We handle this by letting the proxy
  // middleware set Content-Length from req.body (see proxy.middleware.ts).
  app.use(service.prefix, ...middlewares, proxy);
}

/* ------------------------------------------------------------------ */
/*  WebSocket Proxy                                                    */
/* ------------------------------------------------------------------ */

const wsManager = new WebSocketProxyManager();

// Socket.io polling fallback routes (HTTP long-polling before WS upgrade)
for (const { path, middleware } of wsManager.getPollingMiddlewares()) {
  app.use(path, middleware);
  logger.info(`  WS polling route: ${path}/*`);
}

// Attach WS upgrade handler to the HTTP server
wsManager.attachToServer(server);

/* ------------------------------------------------------------------ */
/*  Catch-all                                                          */
/* ------------------------------------------------------------------ */

app.use(notFound);
app.use(gatewayErrorHandler);

/* ------------------------------------------------------------------ */
/*  Start Server                                                       */
/* ------------------------------------------------------------------ */

server.listen(config.port, () => {
  logger.info('='.repeat(60));
  logger.info(`  API Gateway running on port ${config.port}`);
  logger.info(`  Environment: ${config.nodeEnv}`);
  logger.info(`  CORS origin: ${config.corsOrigin}`);
  logger.info('='.repeat(60));
  logger.info('Registered services:');
  restServices.forEach((s: ServiceEntry) =>
    logger.info(`  [REST] ${s.name.padEnd(20)} ${s.prefix.padEnd(20)} → ${s.url}`),
  );
  wsServices.forEach((s: WsServiceEntry) =>
    logger.info(`  [WS]   ${s.name.padEnd(20)} ${s.prefix.padEnd(20)} → ${s.url}`),
  );
  logger.info('='.repeat(60));
});

/* ------------------------------------------------------------------ */
/*  Graceful Shutdown                                                  */
/* ------------------------------------------------------------------ */

const shutdown = (signal: string) => {
  logger.info(`\n${signal} received — shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force exit after 10s
  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection:', reason);
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception:', error);
  process.exit(1);
});

export default app;

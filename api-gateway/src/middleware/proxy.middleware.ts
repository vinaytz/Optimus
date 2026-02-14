import { Request, Response, NextFunction } from 'express';
import { createProxyMiddleware, Options } from 'http-proxy-middleware';
import { ServiceEntry } from '../config/service-registry';
import logger from '../config/logger';

/**
 * Create an HTTP proxy middleware for a given service entry.
 *
 * - Rewrites paths based on the service config
 * - Forwards all headers (including x-user-* from auth)
 * - Handles proxy errors gracefully
 */
export function createServiceProxy(service: ServiceEntry) {
  const proxyOptions: Options = {
    target: service.url,
    changeOrigin: true,
    pathRewrite: service.pathRewrite,
    proxyTimeout: service.timeout,

    onProxyReq: (proxyReq, req, _res) => {
      // Log proxied request
      logger.debug(
        `[PROXY] ${req.method} ${req.url} → ${service.name} ${service.url}`,
      );

      // Forward body for POST/PUT/PATCH if already parsed
      if ((req as any).body && ['POST', 'PUT', 'PATCH'].includes(req.method!)) {
        const bodyData = JSON.stringify((req as any).body);
        proxyReq.setHeader('Content-Type', 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
      }
    },

    onProxyRes: (proxyRes, req, _res) => {
      logger.debug(
        `[PROXY] ${req.method} ${req.url} ← ${proxyRes.statusCode}`,
      );
    },

    onError: (err, req, res) => {
      logger.error(`[PROXY] Error proxying to ${service.name}:`, {
        error: err.message,
        url: req.url,
      });

      // Don't send response if headers already sent
      if (res.headersSent) return;

      const statusCode = (err as any).code === 'ECONNREFUSED' ? 503 : 502;
      const message =
        (err as any).code === 'ECONNREFUSED'
          ? `Service "${service.name}" is unavailable`
          : `Error communicating with "${service.name}"`;

      (res as Response).status(statusCode).json({
        success: false,
        message,
        code: (err as any).code === 'ECONNREFUSED' ? 'SERVICE_UNAVAILABLE' : 'PROXY_ERROR',
        service: service.name,
      });
    },
  };

  return createProxyMiddleware(proxyOptions);
}

/**
 * Generic error handler for the gateway
 */
export const gatewayErrorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  logger.error('Gateway error:', err);

  res.status(500).json({
    success: false,
    message: 'Internal gateway error',
    code: 'GATEWAY_ERROR',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

/**
 * 404 handler for unmatched routes
 */
export const notFound = (_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: 'Route not found. Check the API documentation for available endpoints.',
    code: 'ROUTE_NOT_FOUND',
    availableRoutes: {
      auth: '/api/auth/*',
      org: '/api/org/*',
      classes: '/api/classes/*',
      payments: '/api/payments/*',
      notifications: '/api/notifications/*',
      whiteboard: '/api/whiteboard/*',
      video: '/api/video/*',
      chat: '/api/chat/*',
      health: '/health',
    },
  });
};

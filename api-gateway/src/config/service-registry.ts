import { config } from './index';

/**
 * Service Registry
 *
 * Maps route prefixes to backend service URLs.
 * The gateway rewrites paths before proxying.
 *
 * Example:
 *   Client: GET http://gateway:4000/api/auth/login
 *   Proxy:  GET http://auth-service:4001/api/auth/login
 */
export interface ServiceEntry {
  name: string;
  url: string;
  prefix: string;              // incoming route prefix (used for app.use)
  pathPrefix: string;          // incoming route prefix
  pathRewrite?: Record<string, string>; // optional path rewrite
  requiresAuth: boolean;       // whether JWT is required
  timeout: number;             // proxy timeout in ms
  rateLimit?: {                // per-service rate limit override
    windowMs: number;
    max: number;
  };
}

export const serviceRegistry: ServiceEntry[] = [
  // ─── Auth Service ─────────────────────────────
  {
    name: 'auth-service',
    url: config.services.auth,
    prefix: '/api/auth',
    pathPrefix: '/api/auth',
    pathRewrite: { '^/api/auth': '/api/auth' },
    requiresAuth: false, // login/register don't need auth
    timeout: 10000,
    rateLimit: {
      windowMs: 900000,
      max: 30, // stricter for auth endpoints
    },
  },

  // ─── Organization Service ─────────────────────
  {
    name: 'org-service',
    url: config.services.org,
    prefix: '/api/org',
    pathPrefix: '/api/org',
    pathRewrite: { '^/api/org': '/api' },
    requiresAuth: true,
    timeout: 10000,
  },

  // ─── Class Service ────────────────────────────
  {
    name: 'class-service',
    url: config.services.class,
    prefix: '/api/classes',
    pathPrefix: '/api/classes',
    pathRewrite: { '^/api/classes': '/api' },
    requiresAuth: true,
    timeout: 10000,
  },

  // ─── Payment Service ──────────────────────────
  {
    name: 'payment-service',
    url: config.services.payment,
    prefix: '/api/payments',
    pathPrefix: '/api/payments',
    pathRewrite: { '^/api/payments': '/api/payments' },
    requiresAuth: true,
    timeout: 15000,
  },

  // ─── Notification Service ─────────────────────
  {
    name: 'notification-service',
    url: config.services.notification,
    prefix: '/api/notifications',
    pathPrefix: '/api/notifications',
    pathRewrite: { '^/api/notifications': '/api/notifications' },
    requiresAuth: true,
    timeout: 10000,
  },

  // ─── Whiteboard Service ───────────────────────
  {
    name: 'whiteboard-service',
    url: config.services.whiteboard,
    prefix: '/api/whiteboard',
    pathPrefix: '/api/whiteboard',
    pathRewrite: { '^/api/whiteboard': '/api' },
    requiresAuth: true,
    timeout: 15000,
  },

  // ─── Video Service ────────────────────────────
  {
    name: 'video-service',
    url: config.services.video,
    prefix: '/api/video',
    pathPrefix: '/api/video',
    pathRewrite: { '^/api/video': '/api' },
    requiresAuth: true,
    timeout: 15000,
  },

  // ─── Chat Service ─────────────────────────────
  {
    name: 'chat-service',
    url: config.services.chat,
    prefix: '/api/chat',
    pathPrefix: '/api/chat',
    pathRewrite: { '^/api/chat': '/api' },
    requiresAuth: true,
    timeout: 10000,
  },
];

// Export alias
export const restServices = serviceRegistry;

/**
 * WebSocket service registry
 * Maps ws namespaces to backend service WebSocket URLs
 */
export interface WsServiceEntry {
  name: string;
  url: string;
  prefix: string;      // incoming ws path (used in proxy matching)
  pathPrefix: string;   // incoming ws path
  pathRewrite?: Record<string, string>;
  target: string;       // target ws url
}

export const wsServiceRegistry: WsServiceEntry[] = [
  {
    name: 'whiteboard-ws',
    url: config.services.whiteboard,
    prefix: '/ws/whiteboard',
    pathPrefix: '/ws/whiteboard',
    pathRewrite: { '^/ws/whiteboard': '/socket.io' },
    target: config.services.whiteboard,
  },
  {
    name: 'video-ws',
    url: config.services.video,
    prefix: '/ws/video',
    pathPrefix: '/ws/video',
    pathRewrite: { '^/ws/video': '/socket.io' },
    target: config.services.video,
  },
  {
    name: 'chat-ws',
    url: config.services.chat,
    prefix: '/ws/chat',
    pathPrefix: '/ws/chat',
    pathRewrite: { '^/ws/chat': '/socket.io' },
    target: config.services.chat,
  },
];

// Export alias
export const wsServices = wsServiceRegistry;

/**
 * Find a service by path
 */
export function findServiceByPath(path: string): ServiceEntry | undefined {
  return serviceRegistry.find((s) => path.startsWith(s.pathPrefix));
}

/**
 * Find a WebSocket service by path
 */
export function findWsServiceByPath(path: string): WsServiceEntry | undefined {
  return wsServiceRegistry.find((s) => path.startsWith(s.pathPrefix));
}

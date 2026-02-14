import { createServer, Server as HttpServer, IncomingMessage } from 'http';
import { Socket } from 'net';
import { createProxyMiddleware, Options } from 'http-proxy-middleware';
import { wsServices, WsServiceEntry } from '../config/service-registry';
import logger from '../config/logger';

/**
 * WebSocket proxy manager.
 *
 * Handles the HTTP "upgrade" event and forwards WebSocket connections
 * to the correct backend service based on the URL path:
 *   /ws/whiteboard/* → whiteboard-service:3007
 *   /ws/video/*      → video-service:3005
 *   /ws/chat/*       → chat-service:3006
 *
 * Supports Socket.io's transport negotiation (polling → websocket).
 */
export class WebSocketProxyManager {
  private proxies: Map<string, ReturnType<typeof createProxyMiddleware>> = new Map();

  constructor() {
    this.initProxies();
  }

  /** Create a proxy instance for each WebSocket service. */
  private initProxies(): void {
    for (const ws of wsServices) {
      const options: Options = {
        target: ws.url,
        changeOrigin: true,
        ws: true,
        pathRewrite: ws.pathRewrite,

        onProxyReqWs: (_proxyReq, req) => {
          logger.debug(
            `[WS] Upgrade ${req.url} → ${ws.name} (${ws.url})`,
          );
        },
        onError: (err, req) => {
          logger.error(`[WS] Error proxying to ${ws.name}:`, {
            error: err.message,
            url: req?.url,
          });
        },
      };

      const proxy = createProxyMiddleware(options);
      this.proxies.set(ws.prefix, proxy);
      logger.info(`  WS proxy registered: ${ws.prefix} → ${ws.url}`);
    }
  }

  /**
   * Attach upgrade handler to the HTTP server.
   * Listens for "upgrade" events and routes to the matching proxy.
   */
  public attachToServer(server: HttpServer): void {
    server.on('upgrade', (req: IncomingMessage, socket: Socket, head: Buffer) => {
      const url = req.url || '';

      for (const [prefix, proxy] of this.proxies) {
        if (url.startsWith(prefix) || url.includes(prefix.replace('/ws/', '/socket.io/'))) {
          logger.debug(`[WS] Upgrading connection for ${url} via ${prefix}`);
          (proxy as any).upgrade(req, socket, head);
          return;
        }
      }

      // Also handle Socket.io fallback: Socket.io first uses HTTP polling
      // then upgrades to WebSocket. The path may look like /socket.io/?...
      for (const ws of wsServices) {
        if (url.includes(`path=${encodeURIComponent(ws.prefix)}`)) {
          const proxy = this.proxies.get(ws.prefix);
          if (proxy) {
            (proxy as any).upgrade(req, socket, head);
            return;
          }
        }
      }

      logger.warn(`[WS] No proxy found for upgrade request: ${url}`);
      socket.destroy();
    });

    logger.info('WebSocket proxy upgrade handler attached to server');
  }

  /**
   * Return Socket.io polling fallback middleware for each WebSocket service.
   * Socket.io starts with HTTP long-polling before upgrading to WS.
   */
  public getPollingMiddlewares() {
    return wsServices.map((ws: WsServiceEntry) => {
      const options: Options = {
        target: ws.url,
        changeOrigin: true,
        ws: false,
        pathRewrite: ws.pathRewrite,
        onError: (err, _req, res) => {
          logger.error(`[WS-POLL] Error proxying to ${ws.name}:`, {
            error: err.message,
          });
          if (res && !res.headersSent) {
            (res as any).status(502).json({
              success: false,
              message: `WebSocket service "${ws.name}" unavailable`,
            });
          }
        },
      };

      return {
        path: ws.prefix,
        middleware: createProxyMiddleware(options),
      };
    });
  }
}

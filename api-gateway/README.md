# API Gateway

Central entry point for the **Remote Classroom Platform**. All client requests (REST + WebSocket) flow through this gateway before reaching backend microservices.

## Architecture

```
Client (Browser / Mobile)
        │
        ▼
   ┌──────────────────────────────────────────────┐
   │            API GATEWAY  :4000                 │
   │                                               │
   │  ┌─────────┐  ┌──────────┐  ┌─────────────┐  │
   │  │ Helmet  │  │ Rate     │  │ JWT Auth    │  │
   │  │ CORS    │  │ Limiter  │  │ Middleware  │  │
   │  └────┬────┘  └────┬─────┘  └──────┬──────┘  │
   │       └─────────────┼───────────────┘         │
   │                     ▼                         │
   │            ┌─────────────────┐                │
   │            │  Reverse Proxy  │                │
   │            │  (http-proxy-   │                │
   │            │   middleware)   │                │
   │            └────────┬────────┘                │
   └─────────────────────┼────────────────────────┘
                         │
        ┌────────────────┼────────────────────┐
        ▼                ▼                    ▼
  ┌──────────┐   ┌──────────────┐    ┌──────────────┐
  │Auth :4001│   │Whiteboard    │    │Video   :3005 │
  │Org  :4002│   │       :3007  │    │Chat    :3006 │
  │Class:4003│   │  (WebSocket) │    │  (WebSocket) │
  └──────────┘   └──────────────┘    └──────────────┘
```

## Features

| Feature | Description |
|---|---|
| **Reverse Proxy** | Routes REST requests to correct backend by path prefix |
| **WebSocket Proxy** | Proxies Socket.io connections for whiteboard, video, chat |
| **JWT Auth** | Validates tokens; forwards user info via `X-User-*` headers |
| **Rate Limiting** | Default 100 req/15min; strict 30 req/15min for auth routes |
| **Health Aggregation** | `/health` pings all backends and reports combined status |
| **Security** | Helmet headers, CORS, cookie parser |
| **Graceful Shutdown** | SIGINT/SIGTERM handling |

## Route Mapping

### REST Routes

| Gateway Path | Backend Service | Auth Required |
|---|---|---|
| `/api/auth/*` | auth-service :4001 | No |
| `/api/org/*` | org-service :4002 | Yes |
| `/api/classes/*` | class-service :4003 | Yes |
| `/api/whiteboard/*` | whiteboard-service :3007 | Yes |
| `/api/video/*` | video-service :3005 | Yes |
| `/api/chat/*` | chat-service :3006 | Yes |

### WebSocket Routes

| Gateway Path | Backend Service |
|---|---|
| `/ws/whiteboard` | whiteboard-service :3007 |
| `/ws/video` | video-service :3005 |
| `/ws/chat` | chat-service :3006 |

### Utility Routes

| Path | Description |
|---|---|
| `GET /health` | Aggregated health check of all services |
| `GET /health/live` | Lightweight liveness probe |

## Quick Start

### Development

```bash
# Install dependencies
npm install

# Start in dev mode (hot reload)
npm run dev
```

### Production

```bash
npm run build
npm start
```

### Docker

```bash
# Gateway only
docker build -t rc-api-gateway .
docker run -p 4000:4000 --env-file .env rc-api-gateway

# Full stack (all services)
docker-compose up --build
```

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | 4000 | Gateway port |
| `NODE_ENV` | development | Environment |
| `JWT_SECRET` | (required) | JWT signing secret (must match auth-service) |
| `CORS_ORIGIN` | `*` | Allowed origins (comma-separated) |
| `RATE_LIMIT_WINDOW_MS` | 900000 | Rate limit window (15 min) |
| `RATE_LIMIT_MAX` | 100 | Max requests per window |
| `AUTH_SERVICE_URL` | `http://localhost:4001` | Auth service URL |
| `ORG_SERVICE_URL` | `http://localhost:4002` | Organization service URL |
| `CLASS_SERVICE_URL` | `http://localhost:4003` | Class service URL |
| `WHITEBOARD_SERVICE_URL` | `http://localhost:3007` | Whiteboard service URL |
| `VIDEO_SERVICE_URL` | `http://localhost:3005` | Video service URL |
| `CHAT_SERVICE_URL` | `http://localhost:3006` | Chat service URL |

## Request Flow

1. Client sends `POST http://gateway:4000/api/classes/create` with `Authorization: Bearer <token>`
2. Gateway applies Helmet + CORS + Rate Limiter
3. Route matches `/api/classes/*` → requires auth
4. `authenticateToken` middleware verifies JWT
5. Decoded user info forwarded via headers: `X-User-Id`, `X-User-Role`, etc.
6. Proxy forwards to `http://class-service:4003/api/create`
7. Response flows back through the gateway to the client

## File Structure

```
api-gateway/
├── src/
│   ├── index.ts                    # Main entry — wires everything
│   ├── config/
│   │   ├── index.ts                # Env config
│   │   ├── logger.ts               # Winston logger
│   │   └── service-registry.ts     # Route → service mapping
│   ├── middleware/
│   │   ├── index.ts                # Barrel exports
│   │   ├── auth.middleware.ts       # JWT verification
│   │   ├── proxy.middleware.ts      # HTTP reverse proxy
│   │   ├── rate-limiter.ts          # Rate limiting tiers
│   │   └── ws-proxy.ts             # WebSocket upgrade proxy
│   ├── routes/
│   │   └── health.ts               # Health check endpoints
│   └── types/
│       └── index.ts                # TypeScript interfaces
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
├── nodemon.json
├── .env
├── .env.example
├── .gitignore
└── README.md
```

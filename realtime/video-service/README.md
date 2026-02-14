# Video Streaming Service

A WebRTC-based video conferencing service using **Mediasoup SFU** (Selective Forwarding Unit) for scalable real-time video and audio streaming. Part of the Remote Classroom Platform.

## 🎯 Features

- **WebRTC Video/Audio Streaming** - HD quality with adaptive bitrate
- **Selective Forwarding Unit (SFU)** - Efficient media routing for large rooms
- **Screen Sharing** - Present your screen to participants
- **Participant Management** - Role-based access (teachers/students)
- **Media Controls** - Mute audio, pause video, screen share toggle
- **Room Management** - Create, join, leave rooms with capacity limits
- **Permission System** - Teachers control student media permissions
- **Recording Ready** - Architecture supports recording integration

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Video Service                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────┐     ┌──────────────┐     ┌─────────────────┐   │
│  │   Express   │     │   Socket.io  │     │   Mediasoup     │   │
│  │   REST API  │     │   Signaling  │     │   SFU Workers   │   │
│  └─────────────┘     └──────────────┘     └─────────────────┘   │
│         │                   │                      │             │
│         └───────────────────┼──────────────────────┘             │
│                             │                                     │
│                    ┌────────▼────────┐                           │
│                    │  Room Service   │                           │
│                    │  (Business Logic)│                          │
│                    └────────┬────────┘                           │
│                             │                                     │
│         ┌───────────────────┼───────────────────┐                │
│         │                   │                   │                │
│  ┌──────▼──────┐    ┌───────▼───────┐   ┌──────▼──────┐         │
│  │   MongoDB   │    │     Redis     │   │  Mediasoup  │         │
│  │  (Storage)  │    │   (Cache)     │   │  (Workers)  │         │
│  └─────────────┘    └───────────────┘   └─────────────┘         │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## 📦 Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **WebSocket**: Socket.io
- **WebRTC SFU**: Mediasoup v3
- **Database**: MongoDB
- **Cache**: Redis (optional)
- **Logging**: Winston

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB 6+
- Redis 7+ (optional)
- Python 3.x (for Mediasoup native compilation)
- Build tools (gcc, g++, make)

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit configuration
nano .env

# Start development server
npm run dev
```

### Production

```bash
npm run build
npm start
```

## ⚙️ Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3005` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection | `mongodb://localhost:27017/video-service` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret | Required |
| `CORS_ORIGIN` | Allowed origins | `http://localhost:3000` |
| `MEDIASOUP_NUM_WORKERS` | Worker count | CPU cores |
| `MEDIASOUP_RTC_MIN_PORT` | Min UDP port | `40000` |
| `MEDIASOUP_RTC_MAX_PORT` | Max UDP port | `49999` |
| `MEDIASOUP_ANNOUNCED_IP` | Public IP | Auto-detected |
| `MEDIASOUP_LISTEN_IP` | Listen IP | `0.0.0.0` |

## 📡 API Endpoints

### REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/rooms` | Create a new room |
| `GET` | `/api/rooms/:roomId` | Get room details |
| `DELETE` | `/api/rooms/:roomId` | End/close a room |
| `PATCH` | `/api/rooms/:roomId/settings` | Update room settings |
| `GET` | `/api/rooms/:roomId/logs` | Get participant logs |
| `GET` | `/api/class/:classId/rooms` | Get rooms for a class |
| `GET` | `/api/stats` | Service statistics |

### WebSocket Events

#### Client → Server

| Event | Description | Payload |
|-------|-------------|---------|
| `join-room` | Join a video room | `{ roomId, classId }` |
| `leave-room` | Leave current room | `{ roomId }` |
| `create-transport` | Create WebRTC transport | `{ direction: 'send' \| 'recv' }` |
| `connect-transport` | Connect transport | `{ transportId, dtlsParameters }` |
| `produce` | Start producing media | `{ transportId, kind, rtpParameters }` |
| `consume` | Start consuming media | `{ producerId }` |
| `toggle-audio` | Mute/unmute audio | `{ muted: boolean }` |
| `toggle-video` | Enable/disable video | `{ enabled: boolean }` |
| `toggle-screen-share` | Toggle screen share | `{ enabled: boolean }` |
| `update-permissions` | Update participant perms | `{ participantId, permissions }` |
| `remove-participant` | Kick participant | `{ participantId, reason }` |

#### Server → Client

| Event | Description |
|-------|-------------|
| `room-joined` | Successfully joined room |
| `room-left` | Left room |
| `participant-joined` | New participant arrived |
| `participant-left` | Participant departed |
| `new-producer` | New media available |
| `producer-closed` | Media stream ended |
| `transport-created` | Transport ready to connect |
| `transport-connected` | Transport connected |
| `media-produced` | Successfully producing |
| `media-consumed` | Successfully consuming |
| `permissions-updated` | Permissions changed |
| `error` | Error occurred |

## 🔐 Authentication

The service uses JWT tokens for authentication. Include the token in:

- **REST API**: `Authorization: Bearer <token>` header
- **WebSocket**: `auth.token` in handshake

Token payload structure:
```typescript
{
  userId: string;      // User's unique ID
  email: string;       // User's email
  role: 'teacher' | 'student' | 'admin';
  organizationId?: string;
}
```

## 👥 Roles & Permissions

| Role | Can Create Room | Can Produce Media | Can Share Screen | Can Kick Users |
|------|----------------|-------------------|------------------|----------------|
| Teacher/Admin | ✅ | ✅ | ✅ | ✅ |
| Student | ❌ | Requires permission | Requires permission | ❌ |

## 📁 Project Structure

```
video-service/
├── src/
│   ├── index.ts              # Entry point
│   ├── config/
│   │   ├── index.ts          # Configuration
│   │   ├── database.ts       # MongoDB connection
│   │   ├── redis.ts          # Redis connection
│   │   └── logger.ts         # Winston logger
│   ├── models/
│   │   ├── video-room.model.ts
│   │   └── participant-log.model.ts
│   ├── services/
│   │   ├── mediasoup.service.ts  # Mediasoup workers
│   │   └── room.service.ts       # Room management
│   ├── sockets/
│   │   └── video.socket.ts       # WebSocket handlers
│   ├── controllers/
│   │   └── room.controller.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── room.routes.ts
│   │   └── class.routes.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   └── types/
│       └── index.ts
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

## 🧪 Testing

See [API_TESTING.md](./API_TESTING.md) for detailed testing instructions with curl commands and WebSocket client examples.

## 🐳 Docker

```bash
# Build image
docker build -t video-service .

# Run container
docker run -p 3005:3005 --env-file .env video-service
```

## 📊 Monitoring

The service exposes metrics via the `/api/stats` endpoint:

- Active rooms count
- Total participants
- Mediasoup worker status
- Memory usage
- Connection statistics

## 🔧 Troubleshooting

### Mediasoup fails to compile

```bash
# Install build dependencies
sudo apt-get install -y python3 python3-pip g++ make
```

### UDP ports blocked

Ensure ports 40000-49999 (or your configured range) are open for UDP traffic.

### No audio/video

1. Check browser permissions
2. Verify TURN/STUN configuration
3. Check firewall rules

## 📚 Related Services

- [Whiteboard Service](../whiteboard-service) - Collaborative whiteboard
- [Chat Service](../chat-service) - Real-time messaging
- [Auth Service](../../auth/auth-service) - Authentication

## 📄 License

MIT

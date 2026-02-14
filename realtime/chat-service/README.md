# Chat Service

Real-time messaging and chat service for the Remote Classroom Platform. Supports room-based conversations, direct messaging, typing indicators, read receipts, and message reactions.

## 🎯 Features

- **Real-time Messaging** - Instant message delivery via WebSockets
- **Room Conversations** - Class-wide or group chat rooms
- **Direct Messages** - 1-on-1 private conversations
- **Typing Indicators** - See when others are typing
- **Read Receipts** - Track message read status
- **Message Reactions** - React to messages with emojis
- **Message Editing** - Edit sent messages
- **Message Deletion** - Soft-delete messages
- **Online Presence** - See who's online in real-time
- **Message Search** - Search through conversation history

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Chat Service                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────┐     ┌──────────────┐     ┌─────────────────┐   │
│  │   Express   │     │   Socket.io  │     │  Redis Presence │   │
│  │   REST API  │     │   Real-time  │     │  & Typing State │   │
│  └─────────────┘     └──────────────┘     └─────────────────┘   │
│         │                   │                      │             │
│         └───────────────────┼──────────────────────┘             │
│                             │                                     │
│                    ┌────────▼────────┐                           │
│                    │ Message Service │                           │
│                    │Conversation Svc │                           │
│                    └────────┬────────┘                           │
│                             │                                     │
│         ┌───────────────────┼───────────────────┐                │
│         │                   │                   │                │
│  ┌──────▼──────┐    ┌───────▼───────┐   ┌──────▼──────┐         │
│  │   MongoDB   │    │     Redis     │   │  Socket.io  │         │
│  │  (Messages) │    │  (Presence)   │   │  (Rooms)    │         │
│  └─────────────┘    └───────────────┘   └─────────────┘         │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

## 📦 Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **WebSocket**: Socket.io
- **Database**: MongoDB
- **Cache**: Redis (presence & typing)
- **Logging**: Winston

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MongoDB 6+
- Redis 7+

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
| `PORT` | Server port | `3006` |
| `NODE_ENV` | Environment | `development` |
| `MONGODB_URI` | MongoDB connection | `mongodb://localhost:27017/chat_db` |
| `REDIS_URL` | Redis connection | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret | Required |
| `CORS_ORIGIN` | Allowed origins | `http://localhost:3000` |
| `MAX_MESSAGE_LENGTH` | Max chars per message | `5000` |
| `MAX_FILE_SIZE_MB` | Max file attachment size | `10` |
| `MESSAGE_RETENTION_DAYS` | Message history retention | `90` |

## 📡 API Endpoints

### REST API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Service health check |
| `POST` | `/api/conversations/room` | Create room conversation |
| `POST` | `/api/conversations/direct` | Create direct conversation |
| `GET` | `/api/conversations` | Get user's conversations |
| `GET` | `/api/conversations/:id` | Get conversation details |
| `PATCH` | `/api/conversations/:id` | Update conversation |
| `POST` | `/api/conversations/:id/participants` | Add participants |
| `DELETE` | `/api/conversations/:id/participants/:userId` | Remove participant |
| `POST` | `/api/conversations/:id/archive` | Archive conversation |
| `GET` | `/api/messages/:conversationId` | Get messages |
| `GET` | `/api/messages/:conversationId/search` | Search messages |
| `POST` | `/api/messages/:conversationId` | Send message (REST) |
| `PUT` | `/api/messages/:messageId` | Edit message |
| `DELETE` | `/api/messages/:messageId` | Delete message |
| `GET` | `/api/class/:classId/conversations` | Get class conversations |

### WebSocket Events

#### Client → Server

| Event | Description | Payload |
|-------|-------------|---------|
| `join-conversation` | Join a conversation | `{ conversationId }` |
| `leave-conversation` | Leave a conversation | `{ conversationId }` |
| `send-message` | Send a message | `{ conversationId, content, type?, metadata? }` |
| `edit-message` | Edit a message | `{ messageId, content }` |
| `delete-message` | Delete a message | `{ messageId }` |
| `mark-as-read` | Mark messages as read | `{ conversationId, messageIds }` |
| `typing` | User is typing | `{ conversationId }` |
| `stop-typing` | User stopped typing | `{ conversationId }` |
| `add-reaction` | Add reaction to message | `{ messageId, reaction }` |
| `remove-reaction` | Remove reaction | `{ messageId }` |
| `get-online-users` | Get online users | `{ conversationId }` |

#### Server → Client

| Event | Description |
|-------|-------------|
| `conversation-joined` | Successfully joined conversation |
| `conversation-left` | Left conversation |
| `user-joined-conversation` | User joined conversation |
| `user-left-conversation` | User left conversation |
| `new-message` | New message received |
| `message-edited` | Message was edited |
| `message-deleted` | Message was deleted |
| `messages-read` | Messages marked as read |
| `user-typing` | User is typing |
| `user-stopped-typing` | User stopped typing |
| `reaction-added` | Reaction added to message |
| `reaction-removed` | Reaction removed |
| `online-users` | List of online users |
| `error` | Error occurred |

## 🔐 Authentication

Uses JWT tokens for authentication. Include token in:

- **REST API**: `Authorization: Bearer <token>` header
- **WebSocket**: `auth.token` in handshake

Token payload:
```typescript
{
  userId: string;
  email: string;
  name?: string;
  role: 'teacher' | 'student' | 'admin';
  organizationId?: string;
}
```

## 👥 Message Types

| Type | Description | Usage |
|------|-------------|-------|
| `text` | Plain text message | Default chat messages |
| `file` | File attachment | Documents, PDFs |
| `image` | Image attachment | Photos, screenshots |
| `system` | System message | User joined, settings changed |

## 📁 Project Structure

```
chat-service/
├── src/
│   ├── index.ts              # Entry point
│   ├── config/
│   │   ├── index.ts          # Configuration
│   │   ├── database.ts       # MongoDB connection
│   │   ├── redis.ts          # Redis connection
│   │   └── logger.ts         # Winston logger
│   ├── models/
│   │   ├── message.model.ts
│   │   └── conversation.model.ts
│   ├── services/
│   │   ├── message.service.ts
│   │   ├── conversation.service.ts
│   │   └── presence.service.ts
│   ├── sockets/
│   │   └── chat.socket.ts    # WebSocket handlers
│   ├── controllers/
│   │   ├── message.controller.ts
│   │   └── conversation.controller.ts
│   ├── routes/
│   │   ├── index.ts
│   │   ├── message.routes.ts
│   │   └── conversation.routes.ts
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

See [API_TESTING.md](./API_TESTING.md) for detailed testing instructions.

## 🐳 Docker

```bash
# Build image
docker build -t chat-service .

# Run container
docker run -p 3006:3006 --env-file .env chat-service

# Or use docker-compose
docker-compose up
```

## 📊 Data Models

### Conversation
```typescript
{
  conversationId: string;
  type: 'room' | 'direct';
  name?: string;
  participants: string[];
  lastMessage?: {
    content: string;
    senderId: string;
    timestamp: Date;
  };
  unreadCount: { [userId: string]: number };
  isActive: boolean;
}
```

### Message
```typescript
{
  messageId: string;
  conversationId: string;
  senderId: string;
  content: string;
  type: 'text' | 'file' | 'image' | 'system';
  readBy: Array<{ userId: string; readAt: Date }>;
  reactions?: Array<{ userId: string; reaction: string }>;
  isDeleted: boolean;
}
```

## 🔧 Troubleshooting

### Messages not delivering

1. Check WebSocket connection
2. Verify user is in conversation
3. Check Redis connectivity

### Typing indicators not working

1. Ensure Redis is running
2. Check typing event handlers
3. Verify conversation membership

## 📚 Related Services

- [Whiteboard Service](../whiteboard-service) - Collaborative whiteboard
- [Video Service](../video-service) - Video conferencing
- [Auth Service](../../auth/auth-service) - Authentication

## 📄 License

MIT

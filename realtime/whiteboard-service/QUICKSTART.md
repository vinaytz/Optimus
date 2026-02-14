# Whiteboard Service - Quick Start Guide

Get the whiteboard service up and running in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- MongoDB running (or use Docker)
- Redis running (optional, for caching)

## Option 1: Using Docker (Recommended)

### 1. Start MongoDB and Redis

```bash
cd /home/vinaytz/tldraw/realtime/whiteboard-service
docker-compose up -d
```

This starts:
- MongoDB on `localhost:27017`
- Redis on `localhost:6379`

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment

```bash
cp .env.example .env
```

The default `.env` is already configured for local development.

### 4. Start the Service

```bash
npm run dev
```

✅ Service running on http://localhost:3007

---

## Option 2: Without Docker

### 1. Install MongoDB

**macOS:**
```bash
brew install mongodb-community
brew services start mongodb-community
```

**Ubuntu/Debian:**
```bash
sudo apt install mongodb
sudo systemctl start mongodb
```

**Windows:**
Download from https://www.mongodb.com/try/download/community

### 2. Install Redis (Optional)

**macOS:**
```bash
brew install redis
brew services start redis
```

**Ubuntu/Debian:**
```bash
sudo apt install redis-server
sudo systemctl start redis
```

### 3. Install Dependencies & Start

```bash
npm install
cp .env.example .env
npm run dev
```

---

## Testing the Service

### 1. Health Check

```bash
curl http://localhost:3007/api/health
```

Expected response:
```json
{
  "success": true,
  "message": "Whiteboard service is running",
  "timestamp": "2024-..."
}
```

### 2. Generate Test Tokens

```bash
# Teacher token
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'teacher1', role: 'teacher', name: 'Mr. Smith' }, 'your-super-secret-jwt-key-change-in-production'));"

# Student token
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'student1', role: 'student', name: 'Alice' }, 'your-super-secret-jwt-key-change-in-production'));"
```

Save these tokens for testing!

### 3. Create a Room

```bash
curl -X POST http://localhost:3007/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TEACHER_TOKEN>" \
  -d '{"classId": "class123"}'
```

Response will include a `roomId`.

### 4. Test WebSocket Connection

Run the test client:

```bash
npx ts-node test-client.ts
```

---

## Project Structure

```
whiteboard-service/
├── src/
│   ├── config/           # Configuration files
│   ├── controllers/      # REST API controllers
│   ├── middleware/       # Express middleware
│   ├── models/          # MongoDB models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── sockets/         # WebSocket handlers
│   ├── types/           # TypeScript types
│   ├── utils/           # Utilities
│   └── index.ts         # Entry point
├── logs/                # Application logs
├── test-client.ts       # WebSocket test client
├── docker-compose.yml   # Docker setup
├── package.json
├── tsconfig.json
└── README.md
```

---

## Key Features

✅ **Real-time Collaboration** - Multiple users draw simultaneously
✅ **Permission Management** - Teachers control who can draw
✅ **Auto-save Snapshots** - Whiteboard state persisted
✅ **CRDT Sync** - Conflict-free collaborative editing
✅ **WebSocket + REST API** - Full-featured interface

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| POST | `/api/rooms` | Create room (teacher only) |
| GET | `/api/rooms/:roomId` | Get room details |
| PUT | `/api/rooms/:roomId/permissions` | Update permissions |
| POST | `/api/rooms/:roomId/end` | End room |
| GET | `/api/rooms/:roomId/participants` | Get participants |
| GET | `/api/snapshots/:roomId/latest` | Get latest snapshot |
| GET | `/api/classes/:classId/rooms` | Get rooms for class |

Full API documentation: See [API_TESTING.md](./API_TESTING.md)

---

## WebSocket Events

### Client → Server
- `join-room` - Join a whiteboard room
- `update-permission` - Change user permissions (teacher)
- `request-snapshot` - Save current state

### Server → Client
- `room-joined` - Confirmation of joining
- `user-joined` - Another user joined
- `user-left` - User disconnected
- `permission-updated` - Permission changed

---

## Common Issues

### MongoDB connection failed

**Solution:**
```bash
# Check MongoDB is running
docker ps | grep mongodb

# Or start it
docker-compose up -d mongodb
```

### Port 3007 already in use

**Solution:**
```bash
# Change port in .env
PORT=3008
```

### JWT token invalid

**Solution:**
Make sure `JWT_SECRET` in `.env` matches the one used to generate tokens.

---

## Development Commands

```bash
# Development mode (watch for changes)
npm run dev

# Build TypeScript
npm run build

# Production mode
npm start

# Generate test token
npx ts-node src/utils/token-generator.ts teacher1 teacher "Mr. Smith"
```

---

## Next Steps

1. ✅ Service is running
2. 📝 Review [README.md](./README.md) for full documentation
3. 🧪 Test with [API_TESTING.md](./API_TESTING.md)
4. 🎨 Integrate with TLDraw frontend (see README)
5. 🚀 Build the Chat Service next!

---

## Need Help?

- Check logs: `tail -f logs/combined.log`
- Review error logs: `tail -f logs/error.log`
- Test WebSocket: `npx ts-node test-client.ts`

---

**🎉 Congratulations! Your Whiteboard Service is ready!**

Now you can build the Chat Service, then the Video Service to complete the real-time classroom platform.

# Whiteboard Service

Real-time collaborative whiteboard service for the Remote Classroom Platform using TLDraw and Yjs.

## Features

- 🎨 **Real-time Collaboration**: Multiple users can draw on the same whiteboard simultaneously
- 🔐 **Permission Management**: Teachers control who can draw (read-only/read-write)
- 💾 **Auto-save Snapshots**: Whiteboard state saved periodically
- 🔄 **CRDT Synchronization**: Conflict-free collaborative editing with Yjs
- 📊 **Room Management**: Create, join, and manage whiteboard rooms
- 🔌 **WebSocket Communication**: Low-latency real-time updates via Socket.io

## Technology Stack

- **Express.js** - REST API
- **Socket.io** - WebSocket communication
- **Yjs** - CRDT for collaborative editing
- **TLDraw** - Whiteboard library (client-side integration)
- **MongoDB** - Persistent storage
- **Redis** - Caching and real-time state
- **TypeScript** - Type safety

## Installation

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your configuration
```

## Environment Variables

```env
PORT=3007
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/whiteboard_db
REDIS_HOST=localhost
REDIS_PORT=6379
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGIN=http://localhost:3000
```

## Running the Service

```bash
# Development mode
npm run dev

# Build
npm run build

# Production mode
npm start
```

## API Endpoints

### Room Management

#### Create Room (Teacher only)
```http
POST /api/rooms
Authorization: Bearer <token>

{
  "classId": "class123",
  "metadata": {
    "className": "Math 101"
  }
}
```

#### Get Room Details
```http
GET /api/rooms/:roomId
Authorization: Bearer <token>
```

#### Update Permission (Teacher only)
```http
PUT /api/rooms/:roomId/permissions
Authorization: Bearer <token>

{
  "targetUserId": "student123",
  "permission": "read-write"  // or "read-only"
}
```

#### End Room (Teacher only)
```http
POST /api/rooms/:roomId/end
Authorization: Bearer <token>
```

#### Get Participants
```http
GET /api/rooms/:roomId/participants
Authorization: Bearer <token>
```

### Snapshots

#### Get Latest Snapshot
```http
GET /api/snapshots/:roomId/latest
Authorization: Bearer <token>
```

#### Get Snapshot History
```http
GET /api/snapshots/:roomId/history?limit=10
Authorization: Bearer <token>
```

#### Get Specific Snapshot Version
```http
GET /api/snapshots/:roomId/version/:version
Authorization: Bearer <token>
```

### Classes

#### Get Rooms for a Class
```http
GET /api/classes/:classId/rooms?active=true
```

## WebSocket Events

### Client -> Server

#### Join Room
```javascript
socket.emit('join-room', {
  roomId: 'room123',
  classId: 'class123',
  userName: 'John Doe'
});
```

#### Update Permission (Teacher only)
```javascript
socket.emit('update-permission', {
  roomId: 'room123',
  targetUserId: 'student123',
  permission: 'read-write'
});
```

#### Request Snapshot
```javascript
socket.emit('request-snapshot', {
  roomId: 'room123'
});
```

### Server -> Client

#### Room Joined
```javascript
socket.on('room-joined', (data) => {
  console.log('Joined room:', data);
  // { roomId, classId, permission, participants }
});
```

#### User Joined
```javascript
socket.on('user-joined', (data) => {
  console.log('User joined:', data);
  // { userId, userName, role, permission }
});
```

#### User Left
```javascript
socket.on('user-left', (data) => {
  console.log('User left:', data);
  // { userId }
});
```

#### Permission Updated
```javascript
socket.on('permission-updated', (data) => {
  console.log('Permission updated:', data);
  // { userId, permission, updatedBy }
});
```

## Authentication

The service uses JWT tokens for authentication. Include the token in:

**HTTP Requests:**
```
Authorization: Bearer <your-jwt-token>
```

**WebSocket Connection:**
```javascript
const socket = io('http://localhost:3007', {
  auth: {
    token: 'your-jwt-token'
  }
});
```

## JWT Token Structure (Mock)

For testing, generate a token with:
```javascript
{
  userId: 'user123',
  email: 'user@example.com',
  role: 'teacher', // or 'student'
  name: 'John Doe'
}
```

## Integration with TLDraw (Frontend)

```typescript
import { Tldraw } from '@tldraw/tldraw';
import { useYjsStore } from '@tldraw/store-yjs';
import { io } from 'socket.io-client';

function WhiteboardComponent({ roomId, token, permission }) {
  const socket = io('http://localhost:3007', {
    auth: { token }
  });

  // Join room
  useEffect(() => {
    socket.emit('join-room', {
      roomId,
      classId: 'class123',
      userName: 'John Doe'
    });
  }, []);

  // Use Yjs store for collaborative editing
  const store = useYjsStore({
    roomId: roomId,
    hostUrl: 'ws://localhost:3007'
  });

  return (
    <Tldraw 
      store={store}
      readOnly={permission === 'read-only'}
    />
  );
}
```

## Permission Levels

- **admin**: Full control (teachers only)
- **read-write**: Can draw and edit
- **read-only**: Can only view (default for students)

## Data Models

### WhiteboardRoom
```typescript
{
  roomId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  participants: [{
    userId: string;
    userName: string;
    role: 'teacher' | 'student';
    permission: 'read-only' | 'read-write' | 'admin';
    joinedAt: Date;
    isActive: boolean;
  }];
  createdAt: Date;
  endedAt?: Date;
}
```

### WhiteboardSnapshot
```typescript
{
  roomId: string;
  classId: string;
  snapshot: any; // Yjs document state
  version: number;
  createdBy: string;
  createdAt: Date;
  metadata?: object;
}
```

## Flow Diagram

```
Teacher creates room
  ↓
Students join room (read-only by default)
  ↓
Teacher grants write access to specific students
  ↓
All users with write access can draw simultaneously
  ↓
Changes sync in real-time via Yjs CRDT
  ↓
Snapshots saved periodically
  ↓
Teacher ends room
```

## Development

```bash
# Watch mode
npm run dev

# Type checking
npm run build
```

## Testing

Generate a test JWT token:
```javascript
const jwt = require('jsonwebtoken');

const teacherToken = jwt.sign(
  { userId: 'teacher1', role: 'teacher', name: 'Mr. Smith' },
  'your-super-secret-jwt-key'
);

const studentToken = jwt.sign(
  { userId: 'student1', role: 'student', name: 'Alice' },
  'your-super-secret-jwt-key'
);

console.log('Teacher Token:', teacherToken);
console.log('Student Token:', studentToken);
```

## License

ISC

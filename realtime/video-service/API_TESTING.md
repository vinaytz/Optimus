# API Testing Guide

This guide provides detailed examples for testing the Video Streaming Service API.

## Prerequisites

- Service running on `http://localhost:3005`
- Valid JWT token (see Mock Token section)
- MongoDB and Redis running

## Mock JWT Token

For development testing, use this mock token:

```bash
# Generate a mock token (valid for 24 hours)
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ0ZXN0LXRlYWNoZXItMSIsImVtYWlsIjoidGVhY2hlckB0ZXN0LmNvbSIsInJvbGUiOiJ0ZWFjaGVyIiwib3JnYW5pemF0aW9uSWQiOiJvcmctMSIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxODAwMDAwMDAwfQ.MOCK_SIGNATURE"
```

Or create one at [jwt.io](https://jwt.io) with payload:
```json
{
  "userId": "test-teacher-1",
  "email": "teacher@test.com",
  "role": "teacher",
  "organizationId": "org-1"
}
```

## REST API Testing

### 1. Health Check

```bash
# Check service health
curl http://localhost:3005/api/health

# Expected response:
{
  "status": "ok",
  "service": "video-service",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 12345.67,
  "memory": {
    "heapUsed": 50234567,
    "heapTotal": 100000000
  }
}
```

### 2. Create Room

```bash
# Create a new video room
curl -X POST http://localhost:3005/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "classId": "class-math-101",
    "name": "Math Lecture - Calculus",
    "maxParticipants": 50,
    "settings": {
      "muteOnJoin": true,
      "allowChat": true,
      "allowScreenShare": true,
      "allowRecording": false,
      "studentCanUnmute": false
    }
  }'

# Expected response:
{
  "success": true,
  "data": {
    "roomId": "room_abc123def456",
    "classId": "class-math-101",
    "name": "Math Lecture - Calculus",
    "hostId": "test-teacher-1",
    "status": "active",
    "maxParticipants": 50,
    "participantCount": 0,
    "settings": {...},
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### 3. Get Room Details

```bash
# Get room information
curl http://localhost:3005/api/rooms/room_abc123def456 \
  -H "Authorization: Bearer $TOKEN"

# Expected response:
{
  "success": true,
  "data": {
    "roomId": "room_abc123def456",
    "name": "Math Lecture - Calculus",
    "status": "active",
    "hostId": "test-teacher-1",
    "participants": [...],
    "participantCount": 5,
    "settings": {...}
  }
}
```

### 4. Update Room Settings

```bash
# Update room settings (teachers only)
curl -X PATCH http://localhost:3005/api/rooms/room_abc123def456/settings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "muteOnJoin": false,
    "studentCanUnmute": true,
    "allowScreenShare": false
  }'

# Expected response:
{
  "success": true,
  "message": "Room settings updated",
  "data": {
    "settings": {
      "muteOnJoin": false,
      "studentCanUnmute": true,
      "allowScreenShare": false,
      "allowChat": true,
      "allowRecording": false
    }
  }
}
```

### 5. End Room

```bash
# End/close a room (host only)
curl -X DELETE http://localhost:3005/api/rooms/room_abc123def456 \
  -H "Authorization: Bearer $TOKEN"

# Expected response:
{
  "success": true,
  "message": "Room ended successfully"
}
```

### 6. Get Participant Logs

```bash
# Get join/leave history for a room
curl "http://localhost:3005/api/rooms/room_abc123def456/logs?limit=50&offset=0" \
  -H "Authorization: Bearer $TOKEN"

# Expected response:
{
  "success": true,
  "data": {
    "logs": [
      {
        "participantId": "test-student-1",
        "roomId": "room_abc123def456",
        "action": "join",
        "timestamp": "2024-01-15T10:35:00.000Z",
        "metadata": {
          "role": "student",
          "device": "Chrome/120"
        }
      }
    ],
    "total": 25,
    "limit": 50,
    "offset": 0
  }
}
```

### 7. Get Class Rooms

```bash
# Get all rooms for a class
curl "http://localhost:3005/api/class/class-math-101/rooms?status=active" \
  -H "Authorization: Bearer $TOKEN"

# Expected response:
{
  "success": true,
  "data": {
    "rooms": [...],
    "total": 3
  }
}
```

### 8. Service Statistics

```bash
# Get service statistics (admin only)
curl http://localhost:3005/api/stats \
  -H "Authorization: Bearer $TOKEN"

# Expected response:
{
  "success": true,
  "data": {
    "activeRooms": 5,
    "totalParticipants": 47,
    "mediasoup": {
      "workers": 4,
      "routers": 5
    },
    "uptime": 3600.5,
    "memory": {...}
  }
}
```

---

## WebSocket Testing

### Using Node.js Client

```javascript
// test-client.js
const { io } = require('socket.io-client');

const TOKEN = 'your-jwt-token';
const ROOM_ID = 'room_abc123def456';
const CLASS_ID = 'class-math-101';

const socket = io('http://localhost:3005', {
  auth: {
    token: TOKEN
  },
  transports: ['websocket']
});

// Connection events
socket.on('connect', () => {
  console.log('✅ Connected:', socket.id);
  
  // Join a room
  socket.emit('join-room', { roomId: ROOM_ID, classId: CLASS_ID });
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
});

socket.on('disconnect', (reason) => {
  console.log('🔌 Disconnected:', reason);
});

// Room events
socket.on('room-joined', (data) => {
  console.log('🎥 Joined room:', data);
  console.log('Participants:', data.participants);
  console.log('Permissions:', data.permissions);
  console.log('Router capabilities:', data.routerRtpCapabilities);
});

socket.on('participant-joined', (data) => {
  console.log('👋 Participant joined:', data.participant.name);
});

socket.on('participant-left', (data) => {
  console.log('👋 Participant left:', data.participantId);
});

// Media events
socket.on('new-producer', (data) => {
  console.log('🎬 New producer:', data.producerId, data.kind);
  // Auto-consume the new producer
  socket.emit('consume', { producerId: data.producerId });
});

socket.on('producer-closed', (data) => {
  console.log('🎬 Producer closed:', data.producerId);
});

socket.on('transport-created', (data) => {
  console.log('🚛 Transport created:', data);
});

socket.on('media-produced', (data) => {
  console.log('📹 Now producing:', data.kind, data.producerId);
});

socket.on('media-consumed', (data) => {
  console.log('📺 Now consuming:', data.kind, data.consumerId);
});

// Permissions
socket.on('permissions-updated', (data) => {
  console.log('🔒 Permissions updated:', data.permissions);
});

// Errors
socket.on('error', (data) => {
  console.error('❌ Error:', data.message);
});

// Test commands (uncomment to test)
// setTimeout(() => {
//   socket.emit('create-transport', { direction: 'send' });
// }, 2000);

// setTimeout(() => {
//   socket.emit('toggle-audio', { muted: true });
// }, 5000);

// setTimeout(() => {
//   socket.emit('leave-room', { roomId: ROOM_ID });
// }, 10000);
```

Run with:
```bash
npm install socket.io-client
node test-client.js
```

### Using wscat

```bash
# Install wscat
npm install -g wscat

# Note: wscat doesn't support custom auth, use Node.js client instead
```

### Using Browser DevTools

```javascript
// Paste in browser console
const socket = io('http://localhost:3005', {
  auth: { token: 'your-jwt-token' }
});

socket.on('connect', () => console.log('Connected'));
socket.on('room-joined', (d) => console.log('Joined:', d));
socket.on('error', (e) => console.error('Error:', e));

// Join room
socket.emit('join-room', { 
  roomId: 'room_abc123def456', 
  classId: 'class-math-101' 
});
```

---

## WebRTC Flow Testing

### Complete Join & Stream Flow

```javascript
const { io } = require('socket.io-client');
const mediasoup = require('mediasoup-client');

async function testVideoStream() {
  const socket = io('http://localhost:3005', {
    auth: { token: TOKEN }
  });

  let device;
  let sendTransport;
  let recvTransport;

  socket.on('connect', () => {
    socket.emit('join-room', { roomId: ROOM_ID, classId: CLASS_ID });
  });

  socket.on('room-joined', async (data) => {
    // 1. Load device with router capabilities
    device = new mediasoup.Device();
    await device.load({ routerRtpCapabilities: data.routerRtpCapabilities });
    
    // 2. Create send transport
    socket.emit('create-transport', { direction: 'send' });
  });

  socket.on('transport-created', async (data) => {
    if (data.direction === 'send') {
      // 3. Create send transport locally
      sendTransport = device.createSendTransport(data);
      
      sendTransport.on('connect', ({ dtlsParameters }, callback) => {
        socket.emit('connect-transport', {
          transportId: sendTransport.id,
          dtlsParameters
        });
        socket.once('transport-connected', callback);
      });

      sendTransport.on('produce', ({ kind, rtpParameters }, callback) => {
        socket.emit('produce', {
          transportId: sendTransport.id,
          kind,
          rtpParameters
        });
        socket.once('media-produced', ({ producerId }) => callback({ id: producerId }));
      });

      // 4. Get user media and produce
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });

      for (const track of stream.getTracks()) {
        await sendTransport.produce({ track });
      }

      // 5. Create receive transport
      socket.emit('create-transport', { direction: 'recv' });
    } else {
      // 6. Create receive transport locally
      recvTransport = device.createRecvTransport(data);
      
      recvTransport.on('connect', ({ dtlsParameters }, callback) => {
        socket.emit('connect-transport', {
          transportId: recvTransport.id,
          dtlsParameters
        });
        socket.once('transport-connected', callback);
      });
    }
  });

  socket.on('new-producer', async (data) => {
    // 7. Consume remote producer
    socket.emit('consume', { producerId: data.producerId });
  });

  socket.on('media-consumed', async (data) => {
    // 8. Create consumer and get track
    const consumer = await recvTransport.consume({
      id: data.consumerId,
      producerId: data.producerId,
      kind: data.kind,
      rtpParameters: data.rtpParameters
    });
    
    console.log('Received remote track:', consumer.track);
  });
}
```

---

## Load Testing

### Using Artillery

```yaml
# artillery-config.yml
config:
  target: "http://localhost:3005"
  phases:
    - duration: 60
      arrivalRate: 10
  socketio:
    transports: ["websocket"]
    auth:
      token: "{{ $processEnvironment.TOKEN }}"

scenarios:
  - name: "Join and leave room"
    engine: "socketio"
    flow:
      - emit:
          channel: "join-room"
          data:
            roomId: "load-test-room"
            classId: "load-test-class"
      - think: 30
      - emit:
          channel: "leave-room"
          data:
            roomId: "load-test-room"
```

Run with:
```bash
artillery run artillery-config.yml
```

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| `ROOM_NOT_FOUND` | Room not found | Invalid room ID |
| `ROOM_FULL` | Room is at capacity | Max participants reached |
| `NOT_AUTHORIZED` | Not authorized | Missing/invalid permissions |
| `INVALID_TOKEN` | Invalid token | JWT validation failed |
| `TRANSPORT_ERROR` | Transport error | WebRTC transport issue |
| `PRODUCER_ERROR` | Producer error | Media production failed |
| `CONSUMER_ERROR` | Consumer error | Media consumption failed |

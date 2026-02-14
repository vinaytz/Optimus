# API Testing Guide

## Generate Test Tokens

First, generate JWT tokens for testing:

```bash
# Generate teacher token
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'teacher1', role: 'teacher', name: 'Mr. Smith', email: 'smith@example.com' }, 'your-super-secret-jwt-key-change-in-production'));"

# Generate student token
node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'student1', role: 'student', name: 'Alice', email: 'alice@example.com' }, 'your-super-secret-jwt-key-change-in-production'));"
```

Replace `<TEACHER_TOKEN>` and `<STUDENT_TOKEN>` in the examples below with the generated tokens.

---

## Health Check

```bash
curl http://localhost:3007/api/health
```

---

## Room Management

### Create Room (Teacher only)

```bash
curl -X POST http://localhost:3007/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TEACHER_TOKEN>" \
  -d '{
    "classId": "class123",
    "metadata": {
      "className": "Math 101",
      "organizationId": "org456"
    }
  }'
```

### Get Room Details

```bash
curl http://localhost:3007/api/rooms/<ROOM_ID> \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

### Update Permission (Teacher only)

Grant write access to a student:

```bash
curl -X PUT http://localhost:3007/api/rooms/<ROOM_ID>/permissions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TEACHER_TOKEN>" \
  -d '{
    "targetUserId": "student1",
    "permission": "read-write"
  }'
```

Revoke write access (set to read-only):

```bash
curl -X PUT http://localhost:3007/api/rooms/<ROOM_ID>/permissions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TEACHER_TOKEN>" \
  -d '{
    "targetUserId": "student1",
    "permission": "read-only"
  }'
```

### Get Active Participants

```bash
curl http://localhost:3007/api/rooms/<ROOM_ID>/participants \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

### End Room (Teacher only)

```bash
curl -X POST http://localhost:3007/api/rooms/<ROOM_ID>/end \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

---

## Snapshots

### Get Latest Snapshot

```bash
curl http://localhost:3007/api/snapshots/<ROOM_ID>/latest \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

### Get Snapshot History

```bash
curl "http://localhost:3007/api/snapshots/<ROOM_ID>/history?limit=5" \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

### Get Specific Snapshot Version

```bash
curl http://localhost:3007/api/snapshots/<ROOM_ID>/version/1 \
  -H "Authorization: Bearer <TEACHER_TOKEN>"
```

---

## Classes

### Get Rooms for a Class

Get all rooms:

```bash
curl http://localhost:3007/api/classes/class123/rooms
```

Get only active rooms:

```bash
curl "http://localhost:3007/api/classes/class123/rooms?active=true"
```

---

## Complete Test Flow

```bash
# 1. Generate tokens (copy the output)
TEACHER_TOKEN=$(node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'teacher1', role: 'teacher', name: 'Mr. Smith' }, 'your-super-secret-jwt-key-change-in-production'));")

STUDENT_TOKEN=$(node -e "const jwt = require('jsonwebtoken'); console.log(jwt.sign({ userId: 'student1', role: 'student', name: 'Alice' }, 'your-super-secret-jwt-key-change-in-production'));")

# 2. Create a room
ROOM_RESPONSE=$(curl -s -X POST http://localhost:3007/api/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d '{"classId": "class123"}')

echo "Room created: $ROOM_RESPONSE"

# Extract roomId (requires jq)
ROOM_ID=$(echo $ROOM_RESPONSE | jq -r '.data.roomId')
echo "Room ID: $ROOM_ID"

# 3. Get room details
curl http://localhost:3007/api/rooms/$ROOM_ID \
  -H "Authorization: Bearer $TEACHER_TOKEN"

# 4. Grant permission
curl -X PUT http://localhost:3007/api/rooms/$ROOM_ID/permissions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TEACHER_TOKEN" \
  -d '{"targetUserId": "student1", "permission": "read-write"}'

# 5. Get participants
curl http://localhost:3007/api/rooms/$ROOM_ID/participants \
  -H "Authorization: Bearer $TEACHER_TOKEN"
```

---

## WebSocket Testing (Browser Console)

```javascript
// Connect as teacher
const teacherToken = '<TEACHER_TOKEN>';
const socket = io('http://localhost:3007', {
  auth: { token: teacherToken }
});

// Listen for events
socket.on('connect', () => console.log('Connected'));
socket.on('room-joined', (data) => console.log('Room joined:', data));
socket.on('user-joined', (data) => console.log('User joined:', data));
socket.on('permission-updated', (data) => console.log('Permission updated:', data));

// Join room
socket.emit('join-room', {
  roomId: '<ROOM_ID>',
  classId: 'class123',
  userName: 'Mr. Smith'
});

// Grant permission
socket.emit('update-permission', {
  roomId: '<ROOM_ID>',
  targetUserId: 'student1',
  permission: 'read-write'
});

// Request snapshot
socket.emit('request-snapshot', {
  roomId: '<ROOM_ID>'
});
```

---

## Using Postman

Import this collection:

```json
{
  "info": {
    "name": "Whiteboard Service",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Create Room",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{teacherToken}}"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"classId\": \"class123\",\n  \"metadata\": {\n    \"className\": \"Math 101\"\n  }\n}",
          "options": {
            "raw": {
              "language": "json"
            }
          }
        },
        "url": {
          "raw": "http://localhost:3007/api/rooms",
          "protocol": "http",
          "host": ["localhost"],
          "port": "3007",
          "path": ["api", "rooms"]
        }
      }
    }
  ]
}
```

---

## Quick Start Testing

1. **Start MongoDB**:
   ```bash
   # Using Docker
   docker run -d -p 27017:27017 --name mongodb mongo:latest
   
   # Or using local MongoDB
   mongod
   ```

2. **Start Redis** (optional):
   ```bash
   docker run -d -p 6379:6379 --name redis redis:latest
   ```

3. **Install dependencies**:
   ```bash
   npm install
   ```

4. **Start the service**:
   ```bash
   npm run dev
   ```

5. **Generate tokens and test**:
   ```bash
   # Use the cURL commands above
   ```

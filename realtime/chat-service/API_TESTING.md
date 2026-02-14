# Chat Service API Testing Guide

Comprehensive testing guide for the Chat Service API endpoints and WebSocket events.

## Prerequisites

- Service running on `http://localhost:3006`
- Valid JWT token
- MongoDB and Redis running

## Mock JWT Token

```bash
# For testing (teacher role)
export TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJ0ZWFjaGVyLTEiLCJlbWFpbCI6InRlYWNoZXJAdGVzdC5jb20iLCJuYW1lIjoiVGVhY2hlciBPbmUiLCJyb2xlIjoidGVhY2hlciIsIm9yZ2FuaXphdGlvbklkIjoib3JnLTEifQ.MOCK_SIG"

# For testing (student role)
export STUDENT_TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJzdHVkZW50LTEiLCJlbWFpbCI6InN0dWRlbnRAdGVzdC5jb20iLCJuYW1lIjoiU3R1ZGVudCBPbmUiLCJyb2xlIjoic3R1ZGVudCIsIm9yZ2FuaXphdGlvbklkIjoib3JnLTEifQ.MOCK_SIG"
```

---

## REST API Testing

### 1. Health Check

```bash
curl http://localhost:3006/api/health

# Response:
{
  "status": "ok",
  "service": "chat-service",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 12345.67
}
```

### 2. Create Room Conversation

```bash
# Create a class chat room (teacher only)
curl -X POST http://localhost:3006/api/conversations/room \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "classId": "class-math-101",
    "name": "Math Class Chat",
    "participants": ["teacher-1", "student-1", "student-2"],
    "metadata": {
      "description": "General discussion for Math 101"
    }
  }'

# Response:
{
  "success": true,
  "message": "Room conversation created successfully",
  "data": {
    "conversationId": "conv_room_class-math-101_abc123",
    "type": "room",
    "name": "Math Class Chat",
    "participants": [...],
    "createdBy": "teacher-1"
  }
}
```

### 3. Create Direct Conversation

```bash
# Start 1-on-1 chat
curl -X POST http://localhost:3006/api/conversations/direct \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userId": "student-1"
  }'

# Response:
{
  "success": true,
  "message": "Direct conversation created successfully",
  "data": {
    "conversationId": "conv_direct_xyz789",
    "type": "direct",
    "participants": ["teacher-1", "student-1"]
  }
}
```

### 4. Get User's Conversations

```bash
# Get all conversations for current user
curl http://localhost:3006/api/conversations \
  -H "Authorization: Bearer $TOKEN"

# Response:
{
  "success": true,
  "data": [
    {
      "conversationId": "conv_room_class-math-101_abc123",
      "type": "room",
      "name": "Math Class Chat",
      "participants": [...],
      "lastMessage": {
        "content": "Hello everyone!",
        "senderId": "teacher-1",
        "timestamp": "2024-01-15T10:25:00.000Z"
      },
      "unreadCount": { "student-1": 3 }
    }
  ]
}
```

### 5. Get Conversation Details

```bash
curl http://localhost:3006/api/conversations/conv_room_class-math-101_abc123 \
  -H "Authorization: Bearer $TOKEN"
```

### 6. Get Messages

```bash
# Get last 50 messages
curl "http://localhost:3006/api/messages/conv_room_class-math-101_abc123?limit=50" \
  -H "Authorization: Bearer $TOKEN"

# Get messages before specific message (pagination)
curl "http://localhost:3006/api/messages/conv_room_class-math-101_abc123?limit=50&before=msg_xyz123" \
  -H "Authorization: Bearer $TOKEN"

# Response:
{
  "success": true,
  "data": [
    {
      "messageId": "msg_abc123",
      "conversationId": "conv_room_class-math-101_abc123",
      "senderId": "teacher-1",
      "senderName": "Teacher One",
      "content": "Hello everyone!",
      "type": "text",
      "readBy": [...],
      "reactions": [],
      "createdAt": "2024-01-15T10:20:00.000Z"
    }
  ]
}
```

### 7. Search Messages

```bash
curl "http://localhost:3006/api/messages/conv_room_class-math-101_abc123/search?q=homework&limit=20" \
  -H "Authorization: Bearer $TOKEN"
```

### 8. Send Message (REST)

```bash
# Send text message
curl -X POST http://localhost:3006/api/messages/conv_room_class-math-101_abc123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Don'\''t forget the homework!",
    "type": "text"
  }'

# Send with metadata (reply to message)
curl -X POST http://localhost:3006/api/messages/conv_room_class-math-101_abc123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Thanks for the reminder!",
    "type": "text",
    "metadata": {
      "replyTo": "msg_abc123"
    }
  }'
```

### 9. Edit Message

```bash
curl -X PUT http://localhost:3006/api/messages/msg_abc123 \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Updated message content"
  }'
```

### 10. Delete Message

```bash
curl -X DELETE http://localhost:3006/api/messages/msg_abc123 \
  -H "Authorization: Bearer $TOKEN"
```

### 11. Add Participants to Room

```bash
# Teachers only
curl -X POST http://localhost:3006/api/conversations/conv_room_class-math-101_abc123/participants \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "userIds": ["student-3", "student-4"]
  }'
```

### 12. Remove Participant

```bash
# Teachers only (or users removing themselves)
curl -X DELETE http://localhost:3006/api/conversations/conv_room_class-math-101_abc123/participants/student-1 \
  -H "Authorization: Bearer $TOKEN"
```

### 13. Get Class Conversations

```bash
curl http://localhost:3006/api/class/class-math-101/conversations \
  -H "Authorization: Bearer $TOKEN"
```

---

## WebSocket Testing

### Using Node.js Client

```javascript
// chat-test-client.js
const { io } = require('socket.io-client');

const TOKEN = 'your-jwt-token';
const CONVERSATION_ID = 'conv_room_class-math-101_abc123';

const socket = io('http://localhost:3006', {
  auth: { token: TOKEN },
  transports: ['websocket']
});

// Connection events
socket.on('connect', () => {
  console.log('✅ Connected:', socket.id);
  
  // Join conversation
  socket.emit('join-conversation', { conversationId: CONVERSATION_ID });
});

socket.on('connect_error', (error) => {
  console.error('❌ Connection error:', error.message);
});

// Conversation events
socket.on('conversation-joined', (data) => {
  console.log('🎯 Joined conversation:', data.conversationId);
  console.log('Messages:', data.messages.length);
  console.log('Online users:', data.onlineUsers);
  console.log('Unread count:', data.unreadCount);
});

socket.on('user-joined-conversation', (data) => {
  console.log('👋 User joined:', data.userName);
});

socket.on('user-left-conversation', (data) => {
  console.log('👋 User left:', data.userId);
});

// Message events
socket.on('new-message', (data) => {
  console.log(`💬 ${data.message.senderName}: ${data.message.content}`);
});

socket.on('message-edited', (data) => {
  console.log('✏️ Message edited:', data.messageId);
});

socket.on('message-deleted', (data) => {
  console.log('🗑️ Message deleted:', data.messageId);
});

socket.on('messages-read', (data) => {
  console.log(`👁️ User ${data.userId} read ${data.messageIds.length} messages`);
});

// Typing events
socket.on('user-typing', (data) => {
  console.log(`✍️ ${data.userName} is typing...`);
});

socket.on('user-stopped-typing', (data) => {
  console.log(`✍️ User ${data.userId} stopped typing`);
});

// Reaction events
socket.on('reaction-added', (data) => {
  console.log(`👍 ${data.userId} reacted with ${data.reaction}`);
});

socket.on('reaction-removed', (data) => {
  console.log(`👍 ${data.userId} removed reaction`);
});

// Error handling
socket.on('error', (data) => {
  console.error('❌ Error:', data.message);
});

// Test commands
setTimeout(() => {
  // Send a message
  socket.emit('send-message', {
    conversationId: CONVERSATION_ID,
    content: 'Hello from test client!',
    type: 'text'
  }, (response) => {
    console.log('Message sent:', response);
  });
}, 2000);

setTimeout(() => {
  // Start typing
  socket.emit('typing', { conversationId: CONVERSATION_ID });
}, 4000);

setTimeout(() => {
  // Stop typing
  socket.emit('stop-typing', { conversationId: CONVERSATION_ID });
}, 6000);

setTimeout(() => {
  // Mark messages as read
  socket.emit('mark-as-read', {
    conversationId: CONVERSATION_ID,
    messageIds: ['msg_abc123', 'msg_xyz456']
  }, (response) => {
    console.log('Marked as read:', response);
  });
}, 8000);

setTimeout(() => {
  // Add reaction
  socket.emit('add-reaction', {
    messageId: 'msg_abc123',
    reaction: '👍'
  }, (response) => {
    console.log('Reaction added:', response);
  });
}, 10000);

setTimeout(() => {
  // Get online users
  socket.emit('get-online-users', {
    conversationId: CONVERSATION_ID
  }, (response) => {
    console.log('Online users:', response.users);
  });
}, 12000);
```

Run with:
```bash
npm install socket.io-client
node chat-test-client.js
```

### Using Browser Console

```javascript
const socket = io('http://localhost:3006', {
  auth: { token: 'your-jwt-token' }
});

socket.on('connect', () => console.log('Connected'));
socket.on('conversation-joined', (d) => console.log('Joined:', d));
socket.on('new-message', (d) => console.log('Message:', d.message));

// Join conversation
socket.emit('join-conversation', { 
  conversationId: 'conv_room_class-math-101_abc123' 
});

// Send message
socket.emit('send-message', {
  conversationId: 'conv_room_class-math-101_abc123',
  content: 'Hello!',
  type: 'text'
}, (res) => console.log(res));
```

---

## Complete Flow Example

```bash
# 1. Teacher creates room conversation
CONV_ID=$(curl -s -X POST http://localhost:3006/api/conversations/room \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "classId": "class-101",
    "name": "Test Room",
    "participants": ["teacher-1", "student-1"]
  }' | jq -r '.data.conversationId')

echo "Created conversation: $CONV_ID"

# 2. Send a message via REST
MSG_ID=$(curl -s -X POST http://localhost:3006/api/messages/$CONV_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "First message!",
    "type": "text"
  }' | jq -r '.data.messageId')

echo "Sent message: $MSG_ID"

# 3. Get messages
curl http://localhost:3006/api/messages/$CONV_ID?limit=10 \
  -H "Authorization: Bearer $TOKEN" | jq

# 4. Edit message
curl -X PUT http://localhost:3006/api/messages/$MSG_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "content": "Edited message!"
  }'

# 5. Search messages
curl "http://localhost:3006/api/messages/$CONV_ID/search?q=edited" \
  -H "Authorization: Bearer $TOKEN" | jq
```

---

## Event Flow Diagrams

### Send Message Flow
```
Client                  Server                   Database
  |                       |                         |
  |-- send-message -----> |                         |
  |                       |-- Save to MongoDB ----> |
  |                       |                         |
  |                       |-- Update unread ------> |
  |                       |                         |
  |<-- Acknowledgment --- |                         |
  |                       |                         |
  |<-- new-message ------ |                         |
  |   (broadcast)         |                         |
```

### Typing Indicator Flow
```
Client A               Server                Client B
  |                      |                      |
  |-- typing ----------> |                      |
  |                      |-- Set Redis -------> |
  |                      |                      |
  |                      |-- user-typing -----> |
  |                      |                      |
  |-- stop-typing -----> |                      |
  |                      |-- Clear Redis ------> |
  |                      |                      |
  |                      |-- user-stopped ---->  |
```

---

## Error Codes

| Code | Message | Description |
|------|---------|-------------|
| `CONVERSATION_NOT_FOUND` | Conversation not found | Invalid conversation ID |
| `NOT_PARTICIPANT` | Not a participant | User not in conversation |
| `MESSAGE_TOO_LONG` | Message too long | Exceeds max length |
| `NOT_SENDER` | Only sender can edit/delete | Permission denied |
| `INVALID_TOKEN` | Invalid token | JWT validation failed |

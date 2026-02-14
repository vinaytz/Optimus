/**
 * Video Service Test Client
 * 
 * Usage:
 *   npm install socket.io-client
 *   node test-client.js [roomId] [role]
 *   
 * Examples:
 *   node test-client.js                    # Auto-generate room, teacher role
 *   node test-client.js my-room-123        # Join specific room as teacher
 *   node test-client.js my-room-123 student # Join as student
 */

const { io } = require('socket.io-client');
const readline = require('readline');

// Configuration
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3005';
const ROOM_ID = process.argv[2] || `test-room-${Date.now()}`;
const ROLE = process.argv[3] || 'teacher';
const CLASS_ID = 'test-class-001';

// Generate mock JWT token
function generateToken(role) {
  const payload = {
    userId: `test-${role}-${Date.now()}`,
    email: `${role}@test.com`,
    role: role,
    organizationId: 'test-org-001',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 86400 // 24 hours
  };
  
  // Simple base64 encoding (NOT secure - for testing only)
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = 'TEST_SIGNATURE';
  
  return `${header}.${body}.${signature}`;
}

const TOKEN = generateToken(ROLE);

console.log('='.repeat(60));
console.log('Video Service Test Client');
console.log('='.repeat(60));
console.log(`Server: ${SERVER_URL}`);
console.log(`Room ID: ${ROOM_ID}`);
console.log(`Role: ${ROLE}`);
console.log('='.repeat(60));

// Connect to server
const socket = io(SERVER_URL, {
  auth: { token: TOKEN },
  transports: ['websocket'],
  reconnection: true,
  reconnectionDelay: 1000,
  reconnectionAttempts: 5
});

// Track state
let currentRoom = null;
let sendTransportId = null;
let recvTransportId = null;

// Connection events
socket.on('connect', () => {
  console.log(`\n✅ Connected! Socket ID: ${socket.id}`);
  console.log('\nCommands:');
  console.log('  join        - Join the room');
  console.log('  leave       - Leave the room');
  console.log('  transport   - Create send transport');
  console.log('  mute        - Toggle audio mute');
  console.log('  video       - Toggle video');
  console.log('  screen      - Toggle screen share');
  console.log('  status      - Show current status');
  console.log('  quit        - Exit');
  console.log('');
});

socket.on('connect_error', (error) => {
  console.error(`\n❌ Connection error: ${error.message}`);
});

socket.on('disconnect', (reason) => {
  console.log(`\n🔌 Disconnected: ${reason}`);
  currentRoom = null;
});

socket.on('reconnect', (attemptNumber) => {
  console.log(`\n🔄 Reconnected after ${attemptNumber} attempts`);
});

// Room events
socket.on('room-joined', (data) => {
  currentRoom = data.roomId;
  console.log('\n🎥 Room Joined Successfully!');
  console.log(`   Room ID: ${data.roomId}`);
  console.log(`   Participants: ${data.participants.length}`);
  console.log(`   Your Permissions:`, data.permissions);
  
  if (data.participants.length > 0) {
    console.log('\n   Current participants:');
    data.participants.forEach(p => {
      console.log(`   - ${p.name} (${p.role}) [${p.id}]`);
    });
  }
});

socket.on('room-left', (data) => {
  console.log(`\n👋 Left room: ${data.roomId}`);
  currentRoom = null;
  sendTransportId = null;
  recvTransportId = null;
});

socket.on('participant-joined', (data) => {
  console.log(`\n👤 New participant: ${data.participant.name} (${data.participant.role})`);
});

socket.on('participant-left', (data) => {
  console.log(`\n👤 Participant left: ${data.participantId}`);
  if (data.reason) {
    console.log(`   Reason: ${data.reason}`);
  }
});

// Transport events
socket.on('transport-created', (data) => {
  console.log(`\n🚚 Transport created:`);
  console.log(`   ID: ${data.id}`);
  console.log(`   Direction: ${data.direction}`);
  console.log(`   ICE Candidates: ${data.iceCandidates.length}`);
  
  if (data.direction === 'send') {
    sendTransportId = data.id;
  } else {
    recvTransportId = data.id;
  }
});

socket.on('transport-connected', (data) => {
  console.log(`\n🔗 Transport connected: ${data.transportId}`);
});

// Media events
socket.on('new-producer', (data) => {
  console.log(`\n🎬 New producer available:`);
  console.log(`   Producer ID: ${data.producerId}`);
  console.log(`   Kind: ${data.kind}`);
  console.log(`   Participant: ${data.participantId}`);
});

socket.on('producer-closed', (data) => {
  console.log(`\n🎬 Producer closed: ${data.producerId}`);
});

socket.on('media-produced', (data) => {
  console.log(`\n📹 Now producing ${data.kind}: ${data.producerId}`);
});

socket.on('media-consumed', (data) => {
  console.log(`\n📺 Now consuming ${data.kind}:`);
  console.log(`   Consumer ID: ${data.consumerId}`);
  console.log(`   Producer ID: ${data.producerId}`);
});

// Permission events
socket.on('permissions-updated', (data) => {
  console.log(`\n🔒 Permissions updated:`, data.permissions);
});

socket.on('audio-toggled', (data) => {
  console.log(`\n🔊 Audio ${data.muted ? 'muted' : 'unmuted'}`);
});

socket.on('video-toggled', (data) => {
  console.log(`\n📹 Video ${data.enabled ? 'enabled' : 'disabled'}`);
});

socket.on('screen-share-toggled', (data) => {
  console.log(`\n🖥️ Screen sharing ${data.enabled ? 'started' : 'stopped'}`);
});

// Error events
socket.on('error', (data) => {
  console.error(`\n❌ Error: ${data.message}`);
  if (data.code) {
    console.error(`   Code: ${data.code}`);
  }
});

// Interactive command line
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.on('line', (input) => {
  const cmd = input.trim().toLowerCase();
  
  switch (cmd) {
    case 'join':
      console.log(`\n📤 Joining room: ${ROOM_ID}`);
      socket.emit('join-room', { roomId: ROOM_ID, classId: CLASS_ID });
      break;
      
    case 'leave':
      if (currentRoom) {
        console.log(`\n📤 Leaving room: ${currentRoom}`);
        socket.emit('leave-room', { roomId: currentRoom });
      } else {
        console.log('\n⚠️ Not in a room');
      }
      break;
      
    case 'transport':
      if (currentRoom) {
        console.log('\n📤 Creating send transport');
        socket.emit('create-transport', { direction: 'send' });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'recv':
      if (currentRoom) {
        console.log('\n📤 Creating receive transport');
        socket.emit('create-transport', { direction: 'recv' });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'mute':
      if (currentRoom) {
        console.log('\n📤 Toggling audio');
        socket.emit('toggle-audio', { muted: true });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'unmute':
      if (currentRoom) {
        console.log('\n📤 Unmuting audio');
        socket.emit('toggle-audio', { muted: false });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'video':
      if (currentRoom) {
        console.log('\n📤 Toggling video');
        socket.emit('toggle-video', { enabled: true });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'screen':
      if (currentRoom) {
        console.log('\n📤 Toggling screen share');
        socket.emit('toggle-screen-share', { enabled: true });
      } else {
        console.log('\n⚠️ Join a room first');
      }
      break;
      
    case 'status':
      console.log('\n📊 Status:');
      console.log(`   Connected: ${socket.connected}`);
      console.log(`   Socket ID: ${socket.id}`);
      console.log(`   Current Room: ${currentRoom || 'none'}`);
      console.log(`   Send Transport: ${sendTransportId || 'none'}`);
      console.log(`   Recv Transport: ${recvTransportId || 'none'}`);
      break;
      
    case 'quit':
    case 'exit':
      console.log('\n👋 Goodbye!');
      socket.disconnect();
      rl.close();
      process.exit(0);
      break;
      
    case 'help':
      console.log('\nCommands:');
      console.log('  join        - Join the room');
      console.log('  leave       - Leave the room');
      console.log('  transport   - Create send transport');
      console.log('  recv        - Create receive transport');
      console.log('  mute        - Mute audio');
      console.log('  unmute      - Unmute audio');
      console.log('  video       - Toggle video on');
      console.log('  screen      - Toggle screen share');
      console.log('  status      - Show current status');
      console.log('  quit        - Exit');
      break;
      
    default:
      if (cmd) {
        console.log(`\n⚠️ Unknown command: ${cmd}. Type 'help' for commands.`);
      }
  }
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n👋 Shutting down...');
  socket.disconnect();
  rl.close();
  process.exit(0);
});

console.log('\nType "join" to join the room, or "help" for all commands.\n');

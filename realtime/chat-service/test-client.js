/**
 * Chat Service Test Client
 * 
 * Usage:
 *   npm install socket.io-client
 *   node test-client.js [conversationId] [role]
 *   
 * Examples:
 *   node test-client.js                        # Auto-create conversation, teacher role
 *   node test-client.js conv_room_abc123       # Join specific conversation
 *   node test-client.js conv_room_abc123 student  # Join as student
 */

const { io } = require('socket.io-client');
const readline = require('readline');

// Configuration
const SERVER_URL = process.env.SERVER_URL || 'http://localhost:3006';
const CONVERSATION_ID = process.argv[2] || `conv_test_${Date.now()}`;
const ROLE = process.argv[3] || 'teacher';

// Generate mock JWT token
function generateToken(role) {
  const payload = {
    userId: `${role}-${Date.now()}`,
    email: `${role}@test.com`,
    name: `Test ${role.charAt(0).toUpperCase() + role.slice(1)}`,
    role: role,
    organizationId: 'test-org-001',
  };
  
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  
  return `${header}.${body}.TEST_SIGNATURE`;
}

const TOKEN = generateToken(ROLE);

console.log('='.repeat(60));
console.log('Chat Service Test Client');
console.log('='.repeat(60));
console.log(`Server: ${SERVER_URL}`);
console.log(`Conversation: ${CONVERSATION_ID}`);
console.log(`Role: ${ROLE}`);
console.log('='.repeat(60));

// Connect to server
const socket = io(SERVER_URL, {
  auth: { token: TOKEN },
  transports: ['websocket'],
  reconnection: true,
});

// Track state
let currentConversation = null;
let messages = [];

// Connection events
socket.on('connect', () => {
  console.log(`\n✅ Connected! Socket ID: ${socket.id}`);
  console.log('\nCommands:');
  console.log('  join        - Join the conversation');
  console.log('  leave       - Leave the conversation');
  console.log('  msg <text>  - Send a message');
  console.log('  edit <id>   - Edit a message');
  console.log('  delete <id> - Delete a message');
  console.log('  react <id>  - Add reaction to message');
  console.log('  typing      - Send typing indicator');
  console.log('  stop        - Stop typing indicator');
  console.log('  online      - Get online users');
  console.log('  read        - Mark all as read');
  console.log('  status      - Show current status');
  console.log('  quit        - Exit');
  console.log('');
});

socket.on('connect_error', (error) => {
  console.error(`\n❌ Connection error: ${error.message}`);
});

socket.on('disconnect', (reason) => {
  console.log(`\n🔌 Disconnected: ${reason}`);
  currentConversation = null;
});

// Conversation events
socket.on('conversation-joined', (data) => {
  currentConversation = data.conversationId;
  messages = data.messages || [];
  
  console.log('\n🎯 Conversation Joined!');
  console.log(`   Conversation ID: ${data.conversationId}`);
  console.log(`   Type: ${data.conversation.type}`);
  console.log(`   Participants: ${data.conversation.participants.length}`);
  console.log(`   Messages: ${messages.length}`);
  console.log(`   Online Users: ${data.onlineUsers?.length || 0}`);
  console.log(`   Unread: ${data.unreadCount || 0}`);
  
  if (messages.length > 0) {
    console.log('\n   Recent messages:');
    messages.slice(-5).forEach(m => {
      console.log(`   - ${m.senderName}: ${m.content}`);
    });
  }
});

socket.on('conversation-left', (data) => {
  console.log(`\n👋 Left conversation: ${data.conversationId}`);
  currentConversation = null;
  messages = [];
});

socket.on('user-joined-conversation', (data) => {
  console.log(`\n👋 ${data.userName} joined the conversation`);
});

socket.on('user-left-conversation', (data) => {
  console.log(`\n👋 User ${data.userId} left the conversation`);
});

// Message events
socket.on('new-message', (data) => {
  const msg = data.message;
  messages.push(msg);
  console.log(`\n💬 ${msg.senderName}: ${msg.content}`);
  if (msg.metadata?.replyTo) {
    console.log(`   ↩️  Reply to: ${msg.metadata.replyTo}`);
  }
});

socket.on('message-edited', (data) => {
  console.log(`\n✏️ Message edited: ${data.messageId}`);
  console.log(`   New content: ${data.content}`);
});

socket.on('message-deleted', (data) => {
  console.log(`\n🗑️ Message deleted: ${data.messageId}`);
});

socket.on('messages-read', (data) => {
  console.log(`\n👁️ User ${data.userId} read ${data.messageIds.length} messages`);
});

// Typing events
socket.on('user-typing', (data) => {
  console.log(`\n✍️ ${data.userName} is typing...`);
});

socket.on('user-stopped-typing', (data) => {
  console.log(`\n✍️ User stopped typing`);
});

// Reaction events
socket.on('reaction-added', (data) => {
  console.log(`\n👍 Reaction added: ${data.reaction} by ${data.userId}`);
});

socket.on('reaction-removed', (data) => {
  console.log(`\n👍 Reaction removed by ${data.userId}`);
});

// Online users
socket.on('online-users', (data) => {
  console.log(`\n👥 Online users in conversation:`);
  data.users.forEach(u => {
    console.log(`   - ${u.name} (${u.role})`);
  });
});

// Error handling
socket.on('error', (data) => {
  console.error(`\n❌ Error: ${data.message}`);
});

// Interactive command line
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.on('line', (input) => {
  const parts = input.trim().split(' ');
  const cmd = parts[0].toLowerCase();
  const args = parts.slice(1).join(' ');
  
  switch (cmd) {
    case 'join':
      console.log(`\n📤 Joining conversation: ${CONVERSATION_ID}`);
      socket.emit('join-conversation', { conversationId: CONVERSATION_ID });
      break;
      
    case 'leave':
      if (currentConversation) {
        console.log(`\n📤 Leaving conversation`);
        socket.emit('leave-conversation', { conversationId: currentConversation });
      } else {
        console.log('\n⚠️ Not in a conversation');
      }
      break;
      
    case 'msg':
      if (currentConversation) {
        if (!args) {
          console.log('\n⚠️ Usage: msg <your message>');
          break;
        }
        console.log(`\n📤 Sending message: ${args}`);
        socket.emit('send-message', {
          conversationId: currentConversation,
          content: args,
          type: 'text'
        }, (res) => {
          if (res?.success) {
            console.log(`✅ Message sent (${res.messageId})`);
          } else {
            console.log(`❌ Failed: ${res?.error}`);
          }
        });
      } else {
        console.log('\n⚠️ Join a conversation first');
      }
      break;
      
    case 'edit':
      if (!args) {
        console.log('\n⚠️ Usage: edit <messageId> <new content>');
        break;
      }
      const [editId, ...editContent] = args.split(' ');
      socket.emit('edit-message', {
        messageId: editId,
        content: editContent.join(' ')
      }, (res) => console.log(res?.success ? '✅ Edited' : `❌ ${res?.error}`));
      break;
      
    case 'delete':
      if (!args) {
        console.log('\n⚠️ Usage: delete <messageId>');
        break;
      }
      socket.emit('delete-message', { messageId: args });
      break;
      
    case 'react':
      if (!args) {
        console.log('\n⚠️ Usage: react <messageId> <emoji>');
        break;
      }
      const [msgId, emoji] = args.split(' ');
      socket.emit('add-reaction', {
        messageId: msgId,
        reaction: emoji || '👍'
      });
      break;
      
    case 'typing':
      if (currentConversation) {
        socket.emit('typing', { conversationId: currentConversation });
        console.log('\n✍️ Typing indicator sent');
      }
      break;
      
    case 'stop':
      if (currentConversation) {
        socket.emit('stop-typing', { conversationId: currentConversation });
        console.log('\n✍️ Stopped typing');
      }
      break;
      
    case 'online':
      if (currentConversation) {
        socket.emit('get-online-users', { conversationId: currentConversation });
      }
      break;
      
    case 'read':
      if (currentConversation && messages.length > 0) {
        const messageIds = messages.slice(-10).map(m => m.messageId);
        socket.emit('mark-as-read', {
          conversationId: currentConversation,
          messageIds
        });
        console.log(`\n👁️ Marked ${messageIds.length} messages as read`);
      }
      break;
      
    case 'status':
      console.log('\n📊 Status:');
      console.log(`   Connected: ${socket.connected}`);
      console.log(`   Socket ID: ${socket.id}`);
      console.log(`   Current Conversation: ${currentConversation || 'none'}`);
      console.log(`   Messages: ${messages.length}`);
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
      console.log('  join              - Join the conversation');
      console.log('  leave             - Leave the conversation');
      console.log('  msg <text>        - Send a message');
      console.log('  edit <id> <text>  - Edit a message');
      console.log('  delete <id>       - Delete a message');
      console.log('  react <id> <emoji>- Add reaction');
      console.log('  typing            - Send typing indicator');
      console.log('  stop              - Stop typing indicator');
      console.log('  online            - Get online users');
      console.log('  read              - Mark recent as read');
      console.log('  status            - Show current status');
      console.log('  quit              - Exit');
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

console.log('\nType "join" to join the conversation, or "help" for all commands.\n');

/**
 * Test script for Whiteboard Service
 * Run: ts-node test-client.ts
 */

import { io, Socket } from 'socket.io-client';
import jwt from 'jsonwebtoken';

const JWT_SECRET = 'your-super-secret-jwt-key-change-in-production';
const SERVER_URL = 'http://localhost:3007';

// Generate test tokens
const teacherToken = jwt.sign(
  { userId: 'teacher1', role: 'teacher', name: 'Mr. Smith', email: 'smith@example.com' },
  JWT_SECRET
);

const studentToken = jwt.sign(
  { userId: 'student1', role: 'student', name: 'Alice', email: 'alice@example.com' },
  JWT_SECRET
);

class WhiteboardTestClient {
  private socket: Socket;
  private userName: string;

  constructor(token: string, userName: string) {
    this.userName = userName;
    this.socket = io(SERVER_URL, {
      auth: { token },
    });

    this.setupListeners();
  }

  private setupListeners(): void {
    this.socket.on('connect', () => {
      console.log(`[${this.userName}] Connected to server`);
    });

    this.socket.on('room-joined', (data) => {
      console.log(`[${this.userName}] Joined room:`, data);
    });

    this.socket.on('user-joined', (data) => {
      console.log(`[${this.userName}] User joined:`, data);
    });

    this.socket.on('user-left', (data) => {
      console.log(`[${this.userName}] User left:`, data);
    });

    this.socket.on('permission-updated', (data) => {
      console.log(`[${this.userName}] Permission updated:`, data);
    });

    this.socket.on('error', (error) => {
      console.error(`[${this.userName}] Error:`, error);
    });

    this.socket.on('disconnect', () => {
      console.log(`[${this.userName}] Disconnected`);
    });
  }

  joinRoom(roomId: string, classId: string): void {
    console.log(`[${this.userName}] Joining room ${roomId}...`);
    this.socket.emit('join-room', {
      roomId,
      classId,
      userName: this.userName,
    });
  }

  updatePermission(roomId: string, targetUserId: string, permission: string): void {
    console.log(`[${this.userName}] Updating permission for ${targetUserId} to ${permission}...`);
    this.socket.emit('update-permission', {
      roomId,
      targetUserId,
      permission,
    });
  }

  requestSnapshot(roomId: string): void {
    console.log(`[${this.userName}] Requesting snapshot...`);
    this.socket.emit('request-snapshot', { roomId });
  }

  disconnect(): void {
    this.socket.disconnect();
  }
}

// Test scenario
async function runTest() {
  console.log('\n=== Starting Whiteboard Service Test ===\n');
  console.log('Teacher Token:', teacherToken);
  console.log('Student Token:', studentToken);
  console.log('\n');

  const roomId = 'room_test_' + Date.now();
  const classId = 'class123';

  // Teacher connects
  const teacher = new WhiteboardTestClient(teacherToken, 'Teacher');
  
  await new Promise(resolve => setTimeout(resolve, 1000));

  // Teacher joins room
  teacher.joinRoom(roomId, classId);

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Student connects
  const student = new WhiteboardTestClient(studentToken, 'Alice');

  await new Promise(resolve => setTimeout(resolve, 1000));

  // Student joins room
  student.joinRoom(roomId, classId);

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Teacher grants write permission to student
  teacher.updatePermission(roomId, 'student1', 'read-write');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Teacher revokes write permission
  teacher.updatePermission(roomId, 'student1', 'read-only');

  await new Promise(resolve => setTimeout(resolve, 2000));

  // Request snapshot
  teacher.requestSnapshot(roomId);

  await new Promise(resolve => setTimeout(resolve, 2000));

  console.log('\n=== Test completed ===\n');

  // Cleanup
  teacher.disconnect();
  student.disconnect();

  process.exit(0);
}

// Run the test
if (require.main === module) {
  runTest().catch(console.error);
}

export { WhiteboardTestClient };

import { Server as SocketServer, Socket } from 'socket.io';
import * as Y from 'yjs';
// import { setupWSConnection } from 'y-socket.io/dist/server';
// import WhiteboardRoom from '../models/whiteboard-room.model';
import { PermissionService } from '../services/permission.service';
import { SnapshotService } from '../services/snapshot.service';
import logger from '../config/logger';
import { UserPayload, WhiteboardMessage } from '../types';

// Store for Yjs documents (in-memory, could be Redis for distributed)
const yjsDocuments = new Map<string, Y.Doc>();

export class WhiteboardSocketHandler {
  private io: SocketServer;
  private permissionService: PermissionService;
  private snapshotService: SnapshotService;

  constructor(io: SocketServer) {
    this.io = io;
    this.permissionService = new PermissionService();
    this.snapshotService = new SnapshotService();
  }

  /**
   * Initialize socket handlers
   */
  public initialize(): void {
    this.io.on('connection', (socket: Socket) => {
      const user = (socket as any).user as UserPayload;
      
      if (!user) {
        logger.error('Socket connection without user authentication');
        socket.disconnect();
        return;
      }

      logger.info(`User connected: ${user.userId} (${user.role})`);

      // Handle room join
      socket.on('join-room', async (data) => {
        await this.handleJoinRoom(socket, user, data);
      });

      // Handle permission update request (teacher only)
      socket.on('update-permission', async (data) => {
        await this.handlePermissionUpdate(socket, user, data);
      });

      // Handle Yjs document sync
      socket.on('yjs-sync', (data) => {
        this.handleYjsSync(socket, user, data);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        this.handleDisconnect(socket, user);
      });

      // Handle snapshot request
      socket.on('request-snapshot', async (data) => {
        await this.handleSnapshotRequest(socket, user, data);
      });
    });
  }

  /**
   * Handle user joining a whiteboard room
   */
  private async handleJoinRoom(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; classId: string; userName: string }
  ): Promise<void> {
    try {
      const { roomId, classId, userName } = data;

      // Join the socket.io room
      socket.join(roomId);
      (socket as any).roomId = roomId;

      // Get or create Yjs document
      let yjsDoc = yjsDocuments.get(roomId);
      if (!yjsDoc) {
        yjsDoc = new Y.Doc();
        yjsDocuments.set(roomId, yjsDoc);
        
        // Try to load last snapshot
        const snapshot = await this.snapshotService.getLatestSnapshot(roomId);
        if (snapshot) {
          // Apply snapshot to Yjs doc
          // Y.applyUpdate(yjsDoc, snapshot.snapshot);
        }
      }

      // Setup Yjs WebSocket connection for this socket
      // setupWSConnection(socket as any, yjsDoc);

      // Add participant to room
      const room = await this.permissionService.addParticipant(
        roomId,
        classId,
        user.userId,
        userName,
        user.role
      );

      // Get user's permission level
      const permission = await this.permissionService.getUserPermission(roomId, user.userId);

      // Send current room state to user
      socket.emit('room-joined', {
        roomId,
        classId,
        permission,
        participants: room.participants.filter(p => p.isActive).map(p => ({
          userId: p.userId,
          userName: p.userName,
          role: p.role,
          permission: p.permission,
        })),
      });

      // Notify others about new participant
      socket.to(roomId).emit('user-joined', {
        userId: user.userId,
        userName,
        role: user.role,
        permission,
      });

      logger.info(`User ${user.userId} joined room ${roomId}`);
    } catch (error) {
      logger.error('Error joining room:', error);
      socket.emit('error', { message: 'Failed to join room' });
    }
  }

  /**
   * Handle permission update (teacher grants/revokes write access)
   */
  private async handlePermissionUpdate(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; targetUserId: string; permission: 'read-only' | 'read-write' }
  ): Promise<void> {
    try {
      const { roomId, targetUserId, permission } = data;

      // Only teachers can update permissions
      if (user.role !== 'teacher') {
        socket.emit('error', { message: 'Only teachers can update permissions' });
        return;
      }

      // Update permission
      await this.permissionService.updatePermission(roomId, targetUserId, permission);

      // Notify the target user
      this.io.to(roomId).emit('permission-updated', {
        userId: targetUserId,
        permission,
        updatedBy: user.userId,
      });

      logger.info(`Permission updated: ${targetUserId} -> ${permission} by ${user.userId}`);
    } catch (error) {
      logger.error('Error updating permission:', error);
      socket.emit('error', { message: 'Failed to update permission' });
    }
  }

  /**
   * Handle Yjs synchronization
   */
  private handleYjsSync(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; update: Uint8Array }
  ): void {
    const { roomId, update } = data;
    const yjsDoc = yjsDocuments.get(roomId);

    if (!yjsDoc) {
      socket.emit('error', { message: 'Room not found' });
      return;
    }

    // Apply update to Yjs document
    Y.applyUpdate(yjsDoc, update);

    // Broadcast to other users in the room
    socket.to(roomId).emit('yjs-update', { update });
  }

  /**
   * Handle user disconnect
   */
  private async handleDisconnect(socket: Socket, user: UserPayload): Promise<void> {
    const roomId = (socket as any).roomId;

    if (roomId) {
      try {
        // Mark participant as inactive
        await this.permissionService.removeParticipant(roomId, user.userId);

        // Notify others
        socket.to(roomId).emit('user-left', {
          userId: user.userId,
        });

        logger.info(`User ${user.userId} left room ${roomId}`);
      } catch (error) {
        logger.error('Error handling disconnect:', error);
      }
    }
  }

  /**
   * Handle snapshot request
   */
  private async handleSnapshotRequest(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string }
  ): Promise<void> {
    try {
      const { roomId } = data;
      const yjsDoc = yjsDocuments.get(roomId);

      if (!yjsDoc) {
        socket.emit('error', { message: 'Room not found' });
        return;
      }

      // Get the current state vector
      const stateVector = Y.encodeStateAsUpdate(yjsDoc);

      // Save snapshot
      await this.snapshotService.saveSnapshot(
        roomId,
        (socket as any).classId || 'unknown',
        stateVector,
        user.userId
      );

      socket.emit('snapshot-saved', { success: true });
      logger.info(`Snapshot saved for room ${roomId}`);
    } catch (error) {
      logger.error('Error saving snapshot:', error);
      socket.emit('error', { message: 'Failed to save snapshot' });
    }
  }
}

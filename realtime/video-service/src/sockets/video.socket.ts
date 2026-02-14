import { Server as SocketServer, Socket } from 'socket.io';
import { types as mediasoupTypes } from 'mediasoup';
import { roomService } from '../services/room.service';
import { UserPayload, TransportOptions } from '../types';
import logger from '../config/logger';

/**
 * VideoSocketHandler manages WebRTC signaling via Socket.io
 */
export class VideoSocketHandler {
  private io: SocketServer;

  constructor(io: SocketServer) {
    this.io = io;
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

      // Store user info on socket
      (socket as any).userId = user.userId;
      (socket as any).userName = user.name || 'Unknown';
      (socket as any).userRole = user.role;

      // ============ Room Events ============

      // Join a video room
      socket.on('join-room', async (data, callback) => {
        await this.handleJoinRoom(socket, user, data, callback);
      });

      // Leave room
      socket.on('leave-room', async (data, callback) => {
        await this.handleLeaveRoom(socket, data, callback);
      });

      // ============ Transport Events ============

      // Get router RTP capabilities
      socket.on('get-router-rtp-capabilities', (data, callback) => {
        this.handleGetRouterRtpCapabilities(data, callback);
      });

      // Create WebRTC transport
      socket.on('create-webrtc-transport', async (data, callback) => {
        await this.handleCreateTransport(socket, data, callback);
      });

      // Connect transport
      socket.on('connect-transport', async (data, callback) => {
        await this.handleConnectTransport(socket, data, callback);
      });

      // ============ Producer Events ============

      // Produce (send media)
      socket.on('produce', async (data, callback) => {
        await this.handleProduce(socket, data, callback);
      });

      // Close producer
      socket.on('close-producer', async (data, callback) => {
        await this.handleCloseProducer(socket, data, callback);
      });

      // ============ Consumer Events ============

      // Consume (receive media)
      socket.on('consume', async (data, callback) => {
        await this.handleConsume(socket, data, callback);
      });

      // Resume consumer
      socket.on('resume-consumer', async (data, callback) => {
        await this.handleResumeConsumer(socket, data, callback);
      });

      // ============ Media Control Events ============

      // Toggle video
      socket.on('toggle-video', async (data) => {
        await this.handleToggleVideo(socket, data);
      });

      // Toggle audio
      socket.on('toggle-audio', async (data) => {
        await this.handleToggleAudio(socket, data);
      });

      // ============ Teacher Control Events ============

      // Mute a participant (teacher only)
      socket.on('mute-participant', async (data) => {
        await this.handleMuteParticipant(socket, user, data);
      });

      // Kick a participant (teacher only)
      socket.on('kick-participant', async (data) => {
        await this.handleKickParticipant(socket, user, data);
      });

      // Update room settings (teacher only)
      socket.on('update-room-settings', async (data, callback) => {
        await this.handleUpdateRoomSettings(socket, user, data, callback);
      });

      // ============ Disconnect ============

      socket.on('disconnect', () => {
        this.handleDisconnect(socket, user);
      });
    });

    logger.info('✅ Video Socket.io handlers initialized');
  }

  /**
   * Handle join room
   */
  private async handleJoinRoom(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; classId: string },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, classId } = data;
      const userName = user.name || 'Unknown';

      // Add participant
      const participant = await roomService.addParticipant(
        roomId,
        user.userId,
        userName,
        user.role
      );

      if (!participant) {
        callback({ error: 'Failed to join room. Room may not exist or is full.' });
        return;
      }

      // Join socket room
      socket.join(roomId);
      (socket as any).roomId = roomId;

      // Get router RTP capabilities
      const rtpCapabilities = roomService.getRouterRtpCapabilities(roomId);

      // Get existing producers
      const existingProducers = roomService.getAllProducers(roomId, user.userId);

      // Notify other participants
      socket.to(roomId).emit('new-participant', {
        odekId: user.userId,
        username: userName,
        role: user.role,
      });

      callback({
        success: true,
        rtpCapabilities,
        existingProducers,
        roomInfo: roomService.getRoomInfo(roomId),
      });

      logger.info(`User ${user.userId} joined room ${roomId}`);
    } catch (error: any) {
      logger.error('Error joining room:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle leave room
   */
  private async handleLeaveRoom(
    socket: Socket,
    data: { roomId: string },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId } = data;
      const userId = (socket as any).userId;

      await roomService.removeParticipant(roomId, userId);

      socket.leave(roomId);
      delete (socket as any).roomId;

      // Notify others
      socket.to(roomId).emit('participant-left', { odekId: userId });

      callback({ success: true });
    } catch (error: any) {
      logger.error('Error leaving room:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle get router RTP capabilities
   */
  private handleGetRouterRtpCapabilities(
    data: { roomId: string },
    callback: Function
  ): void {
    try {
      const rtpCapabilities = roomService.getRouterRtpCapabilities(data.roomId);
      if (!rtpCapabilities) {
        callback({ error: 'Room not found' });
        return;
      }
      callback({ rtpCapabilities });
    } catch (error: any) {
      callback({ error: error.message });
    }
  }

  /**
   * Handle create WebRTC transport
   */
  private async handleCreateTransport(
    socket: Socket,
    data: { roomId: string; type: 'producer' | 'consumer' },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, type } = data;
      const userId = (socket as any).userId;

      const transport = await roomService.createTransport(roomId, userId, type);

      if (!transport) {
        callback({ error: 'Failed to create transport' });
        return;
      }

      const transportOptions: TransportOptions = {
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
        sctpParameters: transport.sctpParameters,
      };

      callback({ transportOptions });
    } catch (error: any) {
      logger.error('Error creating transport:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle connect transport
   */
  private async handleConnectTransport(
    socket: Socket,
    data: { roomId: string; transportId: string; dtlsParameters: mediasoupTypes.DtlsParameters },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, transportId, dtlsParameters } = data;
      const userId = (socket as any).userId;

      const success = await roomService.connectTransport(
        roomId,
        userId,
        transportId,
        dtlsParameters
      );

      if (!success) {
        callback({ error: 'Failed to connect transport' });
        return;
      }

      callback({ success: true });
    } catch (error: any) {
      logger.error('Error connecting transport:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle produce (send media)
   */
  private async handleProduce(
    socket: Socket,
    data: {
      roomId: string;
      kind: mediasoupTypes.MediaKind;
      rtpParameters: mediasoupTypes.RtpParameters;
      appData?: Record<string, unknown>;
    },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, kind, rtpParameters, appData } = data;
      const userId = (socket as any).userId;

      const producer = await roomService.createProducer(
        roomId,
        userId,
        kind,
        rtpParameters,
        appData
      );

      if (!producer) {
        callback({ error: 'Failed to create producer' });
        return;
      }

      // Notify other participants about new producer
      socket.to(roomId).emit('new-producer', {
        odekId: userId,
        producerId: producer.id,
        kind: producer.kind,
      });

      callback({ producerId: producer.id });
    } catch (error: any) {
      logger.error('Error producing:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle close producer
   */
  private async handleCloseProducer(
    socket: Socket,
    data: { roomId: string; producerId: string },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, producerId } = data;
      const userId = (socket as any).userId;

      const success = await roomService.closeProducer(roomId, userId, producerId);

      if (!success) {
        callback({ error: 'Failed to close producer' });
        return;
      }

      // Notify others
      socket.to(roomId).emit('producer-closed', {
        odekId: userId,
        producerId,
      });

      callback({ success: true });
    } catch (error: any) {
      logger.error('Error closing producer:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle consume (receive media)
   */
  private async handleConsume(
    socket: Socket,
    data: {
      roomId: string;
      producerId: string;
      rtpCapabilities: mediasoupTypes.RtpCapabilities;
    },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, producerId, rtpCapabilities } = data;
      const userId = (socket as any).userId;

      const consumer = await roomService.createConsumer(
        roomId,
        userId,
        producerId,
        rtpCapabilities
      );

      if (!consumer) {
        callback({ error: 'Failed to create consumer' });
        return;
      }

      callback({
        consumerId: consumer.id,
        producerId: consumer.producerId,
        kind: consumer.kind,
        rtpParameters: consumer.rtpParameters,
      });
    } catch (error: any) {
      logger.error('Error consuming:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle resume consumer
   */
  private async handleResumeConsumer(
    socket: Socket,
    data: { roomId: string; consumerId: string },
    callback: Function
  ): Promise<void> {
    try {
      const { roomId, consumerId } = data;
      const userId = (socket as any).userId;

      const participant = roomService.getParticipant(roomId, userId);
      if (!participant) {
        callback({ error: 'Participant not found' });
        return;
      }

      const consumer = participant.consumers.get(consumerId);
      if (!consumer) {
        callback({ error: 'Consumer not found' });
        return;
      }

      await consumer.resume();
      callback({ success: true });
    } catch (error: any) {
      logger.error('Error resuming consumer:', error);
      callback({ error: error.message });
    }
  }

  /**
   * Handle toggle video
   */
  private async handleToggleVideo(
    socket: Socket,
    data: { roomId: string; enabled: boolean }
  ): Promise<void> {
    const { roomId, enabled } = data;
    const userId = (socket as any).userId;

    const participant = roomService.getParticipant(roomId, userId);
    if (participant) {
      participant.isVideoEnabled = enabled;

      socket.to(roomId).emit('media-state-changed', {
        odekId: userId,
        isVideoEnabled: enabled,
      });
    }
  }

  /**
   * Handle toggle audio
   */
  private async handleToggleAudio(
    socket: Socket,
    data: { roomId: string; enabled: boolean }
  ): Promise<void> {
    const { roomId, enabled } = data;
    const userId = (socket as any).userId;

    const participant = roomService.getParticipant(roomId, userId);
    if (participant) {
      participant.isAudioEnabled = enabled;

      socket.to(roomId).emit('media-state-changed', {
        odekId: userId,
        isAudioEnabled: enabled,
      });
    }
  }

  /**
   * Handle mute participant (teacher only)
   */
  private async handleMuteParticipant(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; targetUserId: string; type: 'audio' | 'video' }
  ): Promise<void> {
    if (user.role !== 'teacher') {
      socket.emit('error', { message: 'Only teachers can mute participants' });
      return;
    }

    const { roomId, targetUserId, type } = data;

    // Notify the target user to mute
    this.io.to(roomId).emit('force-mute', {
      targetUserId,
      type,
      mutedBy: user.userId,
    });

    logger.info(`Teacher ${user.userId} muted ${type} for ${targetUserId} in room ${roomId}`);
  }

  /**
   * Handle kick participant (teacher only)
   */
  private async handleKickParticipant(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; targetUserId: string }
  ): Promise<void> {
    if (user.role !== 'teacher') {
      socket.emit('error', { message: 'Only teachers can kick participants' });
      return;
    }

    const { roomId, targetUserId } = data;

    // Notify the target user
    this.io.to(roomId).emit('kicked', {
      targetUserId,
      kickedBy: user.userId,
    });

    // Remove from room
    await roomService.removeParticipant(roomId, targetUserId);

    socket.to(roomId).emit('participant-left', { odekId: targetUserId });

    logger.info(`Teacher ${user.userId} kicked ${targetUserId} from room ${roomId}`);
  }

  /**
   * Handle update room settings (teacher only)
   */
  private async handleUpdateRoomSettings(
    socket: Socket,
    user: UserPayload,
    data: { roomId: string; settings: any },
    callback: Function
  ): Promise<void> {
    if (user.role !== 'teacher') {
      callback({ error: 'Only teachers can update room settings' });
      return;
    }

    try {
      const { roomId, settings } = data;
      const success = await roomService.updateSettings(roomId, settings);

      if (!success) {
        callback({ error: 'Failed to update settings' });
        return;
      }

      // Notify all participants
      this.io.to(roomId).emit('room-settings-changed', { settings });

      callback({ success: true });
    } catch (error: any) {
      callback({ error: error.message });
    }
  }

  /**
   * Handle disconnect
   */
  private async handleDisconnect(socket: Socket, user: UserPayload): Promise<void> {
    const roomId = (socket as any).roomId;

    if (roomId) {
      await roomService.removeParticipant(roomId, user.userId);
      socket.to(roomId).emit('participant-left', { odekId: user.userId });
    }

    logger.info(`User disconnected: ${user.userId}`);
  }
}

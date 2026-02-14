import { types as mediasoupTypes } from 'mediasoup';
import { v4 as uuidv4 } from 'uuid';
import { VideoRoom, Participant, RoomSettings, RoomInfo } from '../types';
import { mediasoupService } from './mediasoup.service';
import VideoRoomModel from '../models/video-room.model';
import ParticipantLogModel from '../models/participant-log.model';
import { config } from '../config';
import logger from '../config/logger';

/**
 * RoomService manages video rooms and participants
 */
export class RoomService {
  // In-memory store of active rooms
  private rooms: Map<string, VideoRoom> = new Map();

  /**
   * Create a new video room
   */
  async createRoom(
    classId: string,
    teacherId: string,
    teacherName: string,
    settings?: Partial<RoomSettings>
  ): Promise<VideoRoom> {
    const roomId = `video_${classId}_${Date.now()}`;

    // Create Mediasoup router
    const router = await mediasoupService.createRouter();

    const defaultSettings: RoomSettings = {
      maxParticipants: config.maxParticipantsPerRoom,
      allowStudentVideo: true,
      allowStudentAudio: true,
      allowStudentScreenShare: false,
      isRecording: false,
      ...settings,
    };

    const room: VideoRoom = {
      roomId,
      classId,
      teacherId,
      teacherName,
      isActive: true,
      createdAt: new Date(),
      router,
      participants: new Map(),
      settings: defaultSettings,
    };

    // Store in memory
    this.rooms.set(roomId, room);

    // Persist to database
    await VideoRoomModel.create({
      roomId,
      classId,
      teacherId,
      teacherName,
      isActive: true,
      startedAt: new Date(),
      maxParticipants: defaultSettings.maxParticipants,
      settings: defaultSettings,
    });

    logger.info(`Created video room ${roomId} for class ${classId}`);
    return room;
  }

  /**
   * Get a room by ID
   */
  getRoom(roomId: string): VideoRoom | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Add a participant to a room
   */
  async addParticipant(
    roomId: string,
    odekId: string,
    username: string,
    role: 'teacher' | 'student'
  ): Promise<Participant | null> {
    const room = this.rooms.get(roomId);
    if (!room) {
      logger.warn(`Room ${roomId} not found`);
      return null;
    }

    // Check max participants
    if (room.participants.size >= room.settings.maxParticipants) {
      logger.warn(`Room ${roomId} is full`);
      return null;
    }

    const participant: Participant = {
      odekId,
      username,
      role,
      joinedAt: new Date(),
      isVideoEnabled: false,
      isAudioEnabled: false,
      isScreenSharing: false,
      producers: new Map(),
      consumers: new Map(),
    };

    room.participants.set(odekId, participant);

    // Log participation
    await ParticipantLogModel.create({
      roomId,
      odekId,
      username,
      role,
      joinedAt: new Date(),
    });

    // Update total participants
    await VideoRoomModel.updateOne(
      { roomId },
      { $inc: { totalParticipantsJoined: 1 } }
    );

    logger.info(`Participant ${username} (${odekId}) joined room ${roomId}`);
    return participant;
  }

  /**
   * Remove a participant from a room
   */
  async removeParticipant(roomId: string, odekId: string): Promise<void> {
    const room = this.rooms.get(roomId);
    if (!room) return;

    const participant = room.participants.get(odekId);
    if (!participant) return;

    // Close all producers
    for (const producer of participant.producers.values()) {
      producer.close();
    }

    // Close all consumers
    for (const consumer of participant.consumers.values()) {
      consumer.close();
    }

    // Close transports
    if (participant.producerTransport) {
      participant.producerTransport.close();
    }
    if (participant.consumerTransport) {
      participant.consumerTransport.close();
    }

    room.participants.delete(odekId);

    // Update participant log
    const now = new Date();
    await ParticipantLogModel.updateOne(
      { roomId, odekId, leftAt: null },
      {
        $set: {
          leftAt: now,
          duration: Math.floor((now.getTime() - participant.joinedAt.getTime()) / 1000),
        },
      }
    );

    logger.info(`Participant ${participant.username} (${odekId}) left room ${roomId}`);
  }

  /**
   * Create WebRTC transport for a participant
   */
  async createTransport(
    roomId: string,
    odekId: string,
    type: 'producer' | 'consumer'
  ): Promise<mediasoupTypes.WebRtcTransport | null> {
    const room = this.rooms.get(roomId);
    if (!room || !room.router) return null;

    const participant = room.participants.get(odekId);
    if (!participant) return null;

    const transport = await mediasoupService.createWebRtcTransport(room.router);

    if (type === 'producer') {
      participant.producerTransport = transport;
    } else {
      participant.consumerTransport = transport;
    }

    return transport;
  }

  /**
   * Connect a transport
   */
  async connectTransport(
    roomId: string,
    odekId: string,
    transportId: string,
    dtlsParameters: mediasoupTypes.DtlsParameters
  ): Promise<boolean> {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const participant = room.participants.get(odekId);
    if (!participant) return false;

    let transport: mediasoupTypes.WebRtcTransport | undefined;
    
    if (participant.producerTransport?.id === transportId) {
      transport = participant.producerTransport;
    } else if (participant.consumerTransport?.id === transportId) {
      transport = participant.consumerTransport;
    }

    if (!transport) return false;

    await mediasoupService.connectTransport(transport, dtlsParameters);
    return true;
  }

  /**
   * Create a producer
   */
  async createProducer(
    roomId: string,
    odekId: string,
    kind: mediasoupTypes.MediaKind,
    rtpParameters: mediasoupTypes.RtpParameters,
    appData?: Record<string, unknown>
  ): Promise<mediasoupTypes.Producer | null> {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const participant = room.participants.get(odekId);
    if (!participant || !participant.producerTransport) return null;

    // Check permissions for students
    if (participant.role === 'student') {
      if (kind === 'video' && !room.settings.allowStudentVideo) {
        logger.warn(`Student ${odekId} not allowed to produce video`);
        return null;
      }
      if (kind === 'audio' && !room.settings.allowStudentAudio) {
        logger.warn(`Student ${odekId} not allowed to produce audio`);
        return null;
      }
    }

    const producer = await mediasoupService.createProducer(
      participant.producerTransport,
      kind,
      rtpParameters,
      appData
    );

    participant.producers.set(producer.id, producer);

    // Update media state
    if (kind === 'video') {
      participant.isVideoEnabled = true;
    } else if (kind === 'audio') {
      participant.isAudioEnabled = true;
    }

    return producer;
  }

  /**
   * Create a consumer
   */
  async createConsumer(
    roomId: string,
    consumerodekId: string,
    producerId: string,
    rtpCapabilities: mediasoupTypes.RtpCapabilities
  ): Promise<mediasoupTypes.Consumer | null> {
    const room = this.rooms.get(roomId);
    if (!room || !room.router) return null;

    const consumer = room.participants.get(consumerodekId);
    if (!consumer || !consumer.consumerTransport) return null;

    // Find the producer
    let producer: mediasoupTypes.Producer | undefined;
    for (const participant of room.participants.values()) {
      if (participant.producers.has(producerId)) {
        producer = participant.producers.get(producerId);
        break;
      }
    }

    if (!producer) return null;

    const newConsumer = await mediasoupService.createConsumer(
      room.router,
      consumer.consumerTransport,
      producer,
      rtpCapabilities
    );

    if (newConsumer) {
      consumer.consumers.set(newConsumer.id, newConsumer);
    }

    return newConsumer;
  }

  /**
   * Close a producer
   */
  async closeProducer(
    roomId: string,
    odekId: string,
    producerId: string
  ): Promise<boolean> {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const participant = room.participants.get(odekId);
    if (!participant) return false;

    const producer = participant.producers.get(producerId);
    if (!producer) return false;

    // Update media state
    if (producer.kind === 'video') {
      participant.isVideoEnabled = false;
    } else if (producer.kind === 'audio') {
      participant.isAudioEnabled = false;
    }

    producer.close();
    participant.producers.delete(producerId);

    return true;
  }

  /**
   * Update room settings
   */
  async updateSettings(
    roomId: string,
    settings: Partial<RoomSettings>
  ): Promise<boolean> {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    room.settings = { ...room.settings, ...settings };

    await VideoRoomModel.updateOne(
      { roomId },
      { $set: { settings: room.settings } }
    );

    logger.info(`Updated settings for room ${roomId}:`, settings);
    return true;
  }

  /**
   * End a room
   */
  async endRoom(roomId: string): Promise<boolean> {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    // Remove all participants
    for (const [odekId] of room.participants) {
      await this.removeParticipant(roomId, odekId);
    }

    // Close the router
    if (room.router) {
      room.router.close();
    }

    room.isActive = false;

    // Update database
    await VideoRoomModel.updateOne(
      { roomId },
      { $set: { isActive: false, endedAt: new Date() } }
    );

    // Remove from memory
    this.rooms.delete(roomId);

    logger.info(`Ended video room ${roomId}`);
    return true;
  }

  /**
   * Get room info
   */
  getRoomInfo(roomId: string): RoomInfo | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    return {
      roomId: room.roomId,
      classId: room.classId,
      teacherId: room.teacherId,
      teacherName: room.teacherName,
      isActive: room.isActive,
      participantCount: room.participants.size,
      participants: Array.from(room.participants.values()).map((p) => ({
        odekId: p.odekId,
        username: p.username,
        role: p.role,
        isVideoEnabled: p.isVideoEnabled,
        isAudioEnabled: p.isAudioEnabled,
        isScreenSharing: p.isScreenSharing,
      })),
      settings: room.settings,
      createdAt: room.createdAt,
    };
  }

  /**
   * Get all producers in a room (for new participants)
   */
  getAllProducers(roomId: string, excludeodekId?: string): { odekId: string; producerId: string; kind: string }[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];

    const producers: { odekId: string; producerId: string; kind: string }[] = [];

    for (const [odekId, participant] of room.participants) {
      if (odekId === excludeodekId) continue;

      for (const [producerId, producer] of participant.producers) {
        producers.push({
          odekId,
          producerId,
          kind: producer.kind,
        });
      }
    }

    return producers;
  }

  /**
   * Get router RTP capabilities
   */
  getRouterRtpCapabilities(roomId: string): mediasoupTypes.RtpCapabilities | null {
    const room = this.rooms.get(roomId);
    if (!room || !room.router) return null;
    return room.router.rtpCapabilities;
  }

  /**
   * Get participant
   */
  getParticipant(roomId: string, odekId: string): Participant | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;
    return room.participants.get(odekId);
  }
}

// Singleton instance
export const roomService = new RoomService();

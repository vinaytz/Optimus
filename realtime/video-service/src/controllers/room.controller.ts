import { Request, Response } from 'express';
import { roomService } from '../services/room.service';
import { mediasoupService } from '../services/mediasoup.service';
import VideoRoomModel from '../models/video-room.model';
import ParticipantLogModel from '../models/participant-log.model';
import logger from '../config/logger';

/**
 * Create a new video room
 * POST /api/rooms
 */
export const createRoom = async (req: Request, res: Response) => {
  try {
    const { classId, settings, metadata } = req.body;
    const user = req.user!;

    // Only teachers can create rooms
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can create rooms' });
    }

    if (!classId) {
      return res.status(400).json({ message: 'classId is required' });
    }

    const room = await roomService.createRoom(
      classId,
      user.userId,
      user.name || 'Teacher',
      settings
    );

    res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: {
        roomId: room.roomId,
        classId: room.classId,
        teacherId: room.teacherId,
        isActive: room.isActive,
        settings: room.settings,
      },
    });
  } catch (error: any) {
    logger.error('Error creating room:', error);
    res.status(500).json({ message: error.message || 'Failed to create room' });
  }
};

/**
 * Get room details
 * GET /api/rooms/:roomId
 */
export const getRoomDetails = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    const roomInfo = roomService.getRoomInfo(roomId);

    if (!roomInfo) {
      // Try to get from database
      const dbRoom = await VideoRoomModel.findOne({ roomId });
      if (!dbRoom) {
        return res.status(404).json({ message: 'Room not found' });
      }

      return res.status(200).json({
        success: true,
        data: {
          roomId: dbRoom.roomId,
          classId: dbRoom.classId,
          teacherId: dbRoom.teacherId,
          teacherName: dbRoom.teacherName,
          isActive: dbRoom.isActive,
          settings: dbRoom.settings,
          startedAt: dbRoom.startedAt,
          endedAt: dbRoom.endedAt,
        },
      });
    }

    res.status(200).json({
      success: true,
      data: roomInfo,
    });
  } catch (error: any) {
    logger.error('Error getting room details:', error);
    res.status(500).json({ message: error.message || 'Failed to get room details' });
  }
};

/**
 * End a room
 * POST /api/rooms/:roomId/end
 */
export const endRoom = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const user = req.user!;

    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can end rooms' });
    }

    const success = await roomService.endRoom(roomId);

    if (!success) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Room ended successfully',
    });
  } catch (error: any) {
    logger.error('Error ending room:', error);
    res.status(500).json({ message: error.message || 'Failed to end room' });
  }
};

/**
 * Update room settings
 * PUT /api/rooms/:roomId/settings
 */
export const updateRoomSettings = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { settings } = req.body;
    const user = req.user!;

    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can update settings' });
    }

    const success = await roomService.updateSettings(roomId, settings);

    if (!success) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.status(200).json({
      success: true,
      message: 'Settings updated successfully',
    });
  } catch (error: any) {
    logger.error('Error updating settings:', error);
    res.status(500).json({ message: error.message || 'Failed to update settings' });
  }
};

/**
 * Get participant logs for a room
 * GET /api/rooms/:roomId/participants/logs
 */
export const getParticipantLogs = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    const logs = await ParticipantLogModel.find({ roomId })
      .sort({ joinedAt: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      data: logs,
    });
  } catch (error: any) {
    logger.error('Error getting participant logs:', error);
    res.status(500).json({ message: error.message || 'Failed to get logs' });
  }
};

/**
 * Get rooms for a class
 * GET /api/classes/:classId/rooms
 */
export const getClassRooms = async (req: Request, res: Response) => {
  try {
    const { classId } = req.params;
    const { active } = req.query;

    const query: any = { classId };
    if (active === 'true') {
      query.isActive = true;
    }

    const rooms = await VideoRoomModel.find(query)
      .sort({ startedAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      data: rooms.map((room) => ({
        roomId: room.roomId,
        classId: room.classId,
        teacherId: room.teacherId,
        teacherName: room.teacherName,
        isActive: room.isActive,
        startedAt: room.startedAt,
        endedAt: room.endedAt,
        totalParticipantsJoined: room.totalParticipantsJoined,
        settings: room.settings,
      })),
    });
  } catch (error: any) {
    logger.error('Error getting class rooms:', error);
    res.status(500).json({ message: error.message || 'Failed to get rooms' });
  }
};

/**
 * Get Mediasoup stats
 * GET /api/stats
 */
export const getStats = async (req: Request, res: Response) => {
  try {
    const workerStats = await mediasoupService.getStats();

    res.status(200).json({
      success: true,
      data: {
        workers: workerStats,
      },
    });
  } catch (error: any) {
    logger.error('Error getting stats:', error);
    res.status(500).json({ message: error.message || 'Failed to get stats' });
  }
};

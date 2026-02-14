import { Request, Response } from 'express';
import WhiteboardRoom from '../models/whiteboard-room.model';
import { PermissionService } from '../services/permission.service';
import { SnapshotService } from '../services/snapshot.service';
import logger from '../config/logger';

const permissionService = new PermissionService();
const snapshotService = new SnapshotService();

/**
 * Create a new whiteboard room
 * POST /api/rooms
 */
export const createRoom = async (req: Request, res: Response) => {
  try {
    const { classId, metadata } = req.body;
    const user = req.user!;

    // Only teachers can create rooms
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can create rooms' });
    }

    // Generate unique roomId
    const roomId = `room_${classId}_${Date.now()}`;

    const room = await WhiteboardRoom.create({
      roomId,
      classId,
      teacherId: user.userId,
      teacherName: user.name || 'Teacher',
      isActive: true,
      participants: [],
      metadata: metadata || {},
    });

    logger.info(`Room created: ${roomId} by teacher ${user.userId}`);

    res.status(201).json({
      success: true,
      message: 'Room created successfully',
      data: {
        roomId: room.roomId,
        classId: room.classId,
        isActive: room.isActive,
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

    const room = await WhiteboardRoom.findOne({ roomId });

    if (!room) {
      return res.status(404).json({ message: 'Room not found' });
    }

    res.status(200).json({
      success: true,
      data: {
        roomId: room.roomId,
        classId: room.classId,
        teacherId: room.teacherId,
        teacherName: room.teacherName,
        isActive: room.isActive,
        participantCount: room.participants.filter(p => p.isActive).length,
        participants: room.participants
          .filter(p => p.isActive)
          .map(p => ({
            userId: p.userId,
            userName: p.userName,
            role: p.role,
            permission: p.permission,
            joinedAt: p.joinedAt,
          })),
        createdAt: room.createdAt,
        endedAt: room.endedAt,
      },
    });
  } catch (error: any) {
    logger.error('Error getting room details:', error);
    res.status(500).json({ message: error.message || 'Failed to get room details' });
  }
};

/**
 * Update user permission in a room
 * PUT /api/rooms/:roomId/permissions
 */
export const updatePermission = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { targetUserId, permission } = req.body;
    const user = req.user!;

    // Only teachers can update permissions
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can update permissions' });
    }

    // Validate permission
    if (!['read-only', 'read-write'].includes(permission)) {
      return res.status(400).json({ message: 'Invalid permission value' });
    }

    await permissionService.updatePermission(roomId, targetUserId, permission);

    res.status(200).json({
      success: true,
      message: 'Permission updated successfully',
      data: {
        userId: targetUserId,
        permission,
      },
    });
  } catch (error: any) {
    logger.error('Error updating permission:', error);
    res.status(500).json({ message: error.message || 'Failed to update permission' });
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

    // Only teachers can end rooms
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can end rooms' });
    }

    await permissionService.endRoom(roomId, user.userId);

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
 * Get active participants in a room
 * GET /api/rooms/:roomId/participants
 */
export const getParticipants = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    const participants = await permissionService.getActiveParticipants(roomId);

    res.status(200).json({
      success: true,
      data: participants.map(p => ({
        userId: p.userId,
        userName: p.userName,
        role: p.role,
        permission: p.permission,
        joinedAt: p.joinedAt,
      })),
    });
  } catch (error: any) {
    logger.error('Error getting participants:', error);
    res.status(500).json({ message: error.message || 'Failed to get participants' });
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

    const rooms = await WhiteboardRoom.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: rooms.map(room => ({
        roomId: room.roomId,
        classId: room.classId,
        teacherId: room.teacherId,
        teacherName: room.teacherName,
        isActive: room.isActive,
        participantCount: room.participants.filter(p => p.isActive).length,
        createdAt: room.createdAt,
        endedAt: room.endedAt,
      })),
    });
  } catch (error: any) {
    logger.error('Error getting class rooms:', error);
    res.status(500).json({ message: error.message || 'Failed to get class rooms' });
  }
};

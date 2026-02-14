import WhiteboardRoom, { IWhiteboardRoom, PermissionLevel } from '../models/whiteboard-room.model';
import logger from '../config/logger';

export class PermissionService {
  /**
   * Add a participant to a whiteboard room
   */
  async addParticipant(
    roomId: string,
    classId: string,
    userId: string,
    userName: string,
    role: 'teacher' | 'student'
  ): Promise<IWhiteboardRoom> {
    try {
      // Find or create room
      let room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        // Create new room (first user should be teacher)
        if (role !== 'teacher') {
          throw new Error('Room must be created by a teacher');
        }

        room = await WhiteboardRoom.create({
          roomId,
          classId,
          teacherId: userId,
          teacherName: userName,
          isActive: true,
          participants: [
            {
              userId,
              userName,
              role,
              permission: 'admin',
              joinedAt: new Date(),
              isActive: true,
            },
          ],
        });

        logger.info(`Created new room: ${roomId} by teacher ${userId}`);
      } else {
        // Check if participant already exists
        const existingParticipant = room.participants.find(p => p.userId === userId);

        if (existingParticipant) {
          // Reactivate if inactive
          existingParticipant.isActive = true;
          existingParticipant.joinedAt = new Date();
        } else {
          // Add new participant
          const permission: PermissionLevel = role === 'teacher' ? 'admin' : 'read-only';
          
          room.participants.push({
            userId,
            userName,
            role,
            permission,
            joinedAt: new Date(),
            isActive: true,
          });
        }

        await room.save();
        logger.info(`Added participant ${userId} to room ${roomId}`);
      }

      return room;
    } catch (error) {
      logger.error('Error adding participant:', error);
      throw error;
    }
  }

  /**
   * Remove/deactivate a participant from a room
   */
  async removeParticipant(roomId: string, userId: string): Promise<void> {
    try {
      const room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        return;
      }

      const participant = room.participants.find(p => p.userId === userId);
      if (participant) {
        participant.isActive = false;
      }

      await room.save();
      logger.info(`Removed participant ${userId} from room ${roomId}`);
    } catch (error) {
      logger.error('Error removing participant:', error);
      throw error;
    }
  }

  /**
   * Update a user's permission in a room
   */
  async updatePermission(
    roomId: string,
    userId: string,
    permission: 'read-only' | 'read-write'
  ): Promise<void> {
    try {
      const room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        throw new Error('Room not found');
      }

      const participant = room.participants.find(p => p.userId === userId && p.isActive);

      if (!participant) {
        throw new Error('Participant not found');
      }

      // Don't allow changing teacher's permission
      if (participant.role === 'teacher') {
        throw new Error('Cannot change teacher permission');
      }

      participant.permission = permission;
      await room.save();

      logger.info(`Updated permission for ${userId} in room ${roomId} to ${permission}`);
    } catch (error) {
      logger.error('Error updating permission:', error);
      throw error;
    }
  }

  /**
   * Get a user's permission level in a room
   */
  async getUserPermission(roomId: string, userId: string): Promise<PermissionLevel> {
    try {
      const room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        throw new Error('Room not found');
      }

      const participant = room.participants.find(p => p.userId === userId && p.isActive);

      if (!participant) {
        throw new Error('User not in room');
      }

      return participant.permission;
    } catch (error) {
      logger.error('Error getting user permission:', error);
      throw error;
    }
  }

  /**
   * Check if a user has write permission
   */
  async canUserWrite(roomId: string, userId: string): Promise<boolean> {
    try {
      const permission = await this.getUserPermission(roomId, userId);
      return permission === 'read-write' || permission === 'admin';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get all active participants in a room
   */
  async getActiveParticipants(roomId: string) {
    try {
      const room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        return [];
      }

      return room.participants.filter(p => p.isActive);
    } catch (error) {
      logger.error('Error getting active participants:', error);
      return [];
    }
  }

  /**
   * End a room (mark as inactive)
   */
  async endRoom(roomId: string, teacherId: string): Promise<void> {
    try {
      const room = await WhiteboardRoom.findOne({ roomId });

      if (!room) {
        throw new Error('Room not found');
      }

      if (room.teacherId !== teacherId) {
        throw new Error('Only the teacher who created the room can end it');
      }

      room.isActive = false;
      room.endedAt = new Date();
      
      // Mark all participants as inactive
      room.participants.forEach(p => {
        p.isActive = false;
      });

      await room.save();
      logger.info(`Room ${roomId} ended by teacher ${teacherId}`);
    } catch (error) {
      logger.error('Error ending room:', error);
      throw error;
    }
  }
}

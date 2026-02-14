import { v4 as uuidv4 } from 'uuid';
import Conversation from '../models/conversation.model';
import logger from '../config/logger';

export class ConversationService {
  /**
   * Create a room conversation (for class chat)
   */
  async createRoomConversation(data: {
    classId: string;
    roomId?: string;
    name: string;
    createdBy: string;
    participants: string[];
    metadata?: any;
  }) {
    try {
      const conversationId = `conv_room_${data.classId}_${uuidv4()}`;

      const conversation = await Conversation.create({
        conversationId,
        type: 'room',
        classId: data.classId,
        roomId: data.roomId || data.classId,
        name: data.name,
        participants: data.participants,
        createdBy: data.createdBy,
        isActive: true,
        metadata: data.metadata || {},
        unreadCount: new Map(),
      });

      logger.info(`Room conversation created: ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error creating room conversation:', error);
      throw error;
    }
  }

  /**
   * Create a direct conversation (1-on-1 chat)
   */
  async createDirectConversation(userId1: string, userId2: string) {
    try {
      // Check if direct conversation already exists
      const existing = await Conversation.findOne({
        type: 'direct',
        participants: { $all: [userId1, userId2], $size: 2 },
      });

      if (existing) {
        return existing;
      }

      const conversationId = `conv_direct_${uuidv4()}`;

      const conversation = await Conversation.create({
        conversationId,
        type: 'direct',
        participants: [userId1, userId2],
        createdBy: userId1,
        isActive: true,
        unreadCount: new Map(),
      });

      logger.info(`Direct conversation created: ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error creating direct conversation:', error);
      throw error;
    }
  }

  /**
   * Get conversation by ID
   */
  async getConversation(conversationId: string) {
    try {
      const conversation = await Conversation.findOne({ conversationId });

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      return conversation;
    } catch (error: any) {
      logger.error('Error getting conversation:', error);
      throw error;
    }
  }

  /**
   * Get user's conversations
   */
  async getUserConversations(userId: string) {
    try {
      const conversations = await Conversation.find({
        participants: userId,
        isActive: true,
      })
        .sort({ 'lastMessage.timestamp': -1 })
        .lean();

      return conversations;
    } catch (error: any) {
      logger.error('Error getting user conversations:', error);
      throw error;
    }
  }

  /**
   * Get conversations for a class
   */
  async getClassConversations(classId: string) {
    try {
      const conversations = await Conversation.find({
        classId,
        type: 'room',
        isActive: true,
      })
        .sort({ createdAt: -1 })
        .lean();

      return conversations;
    } catch (error: any) {
      logger.error('Error getting class conversations:', error);
      throw error;
    }
  }

  /**
   * Add participants to a conversation
   */
  async addParticipants(conversationId: string, userIds: string[]) {
    try {
      const conversation = await Conversation.findOne({ conversationId });

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      if (conversation.type === 'direct') {
        throw new Error('Cannot add participants to direct conversation');
      }

      // Add only new participants
      const newParticipants = userIds.filter(
        id => !conversation.participants.includes(id)
      );

      if (newParticipants.length === 0) {
        return conversation;
      }

      conversation.participants.push(...newParticipants);
      await conversation.save();

      logger.info(`Added ${newParticipants.length} participants to ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error adding participants:', error);
      throw error;
    }
  }

  /**
   * Remove participant from a conversation
   */
  async removeParticipant(conversationId: string, userId: string) {
    try {
      const conversation = await Conversation.findOne({ conversationId });

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      if (conversation.type === 'direct') {
        throw new Error('Cannot remove participants from direct conversation');
      }

      conversation.participants = conversation.participants.filter(id => id !== userId);
      await conversation.save();

      logger.info(`Removed user ${userId} from ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error removing participant:', error);
      throw error;
    }
  }

  /**
   * Update conversation metadata
   */
  async updateConversation(
    conversationId: string,
    updates: { name?: string; metadata?: any }
  ) {
    try {
      const conversation = await Conversation.findOne({ conversationId });

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      if (updates.name) {
        conversation.name = updates.name;
      }

      if (updates.metadata) {
        conversation.metadata = {
          ...conversation.metadata,
          ...updates.metadata,
        };
      }

      await conversation.save();

      logger.info(`Conversation updated: ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error updating conversation:', error);
      throw error;
    }
  }

  /**
   * Archive/deactivate a conversation
   */
  async archiveConversation(conversationId: string) {
    try {
      const conversation = await Conversation.findOneAndUpdate(
        { conversationId },
        { isActive: false },
        { new: true }
      );

      if (!conversation) {
        throw new Error('Conversation not found');
      }

      logger.info(`Conversation archived: ${conversationId}`);

      return conversation;
    } catch (error: any) {
      logger.error('Error archiving conversation:', error);
      throw error;
    }
  }

  /**
   * Get unread count for user in a conversation
   */
  async getUnreadCount(conversationId: string, userId: string): Promise<number> {
    try {
      const conversation = await Conversation.findOne({ conversationId });

      if (!conversation) {
        return 0;
      }

      return conversation.unreadCount.get(userId) || 0;
    } catch (error: any) {
      logger.error('Error getting unread count:', error);
      return 0;
    }
  }
}

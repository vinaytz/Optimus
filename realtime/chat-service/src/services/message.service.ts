import { v4 as uuidv4 } from 'uuid';
import Message from '../models/message.model';
import Conversation from '../models/conversation.model';
import logger from '../config/logger';
import { config } from '../config';

export class MessageService {
  /**
   * Send a message to a conversation
   */
  async sendMessage(data: {
    conversationId: string;
    senderId: string;
    senderName: string;
    senderRole: 'teacher' | 'student' | 'admin';
    content: string;
    type?: 'text' | 'file' | 'image' | 'system';
    metadata?: any;
  }) {
    try {
      // Validate content length
      if (data.content.length > config.maxMessageLength) {
        throw new Error(`Message exceeds maximum length of ${config.maxMessageLength} characters`);
      }

      // Check if conversation exists
      const conversation = await Conversation.findOne({ conversationId: data.conversationId });
      if (!conversation) {
        throw new Error('Conversation not found');
      }

      // Check if sender is participant
      if (!conversation.participants.includes(data.senderId)) {
        throw new Error('User is not a participant of this conversation');
      }

      // Create message
      const messageId = `msg_${uuidv4()}`;
      const message = await Message.create({
        messageId,
        conversationId: data.conversationId,
        senderId: data.senderId,
        senderName: data.senderName,
        senderRole: data.senderRole,
        content: data.content,
        type: data.type || 'text',
        metadata: data.metadata || {},
        readBy: [{ userId: data.senderId, readAt: new Date() }],
        isDeleted: false,
      });

      // Update conversation's last message
      await this.updateConversationLastMessage(
        data.conversationId,
        data.content,
        data.senderId
      );

      // Increment unread count for other participants
      await this.incrementUnreadCount(data.conversationId, data.senderId);

      logger.info(`Message sent: ${messageId} in conversation ${data.conversationId}`);

      return message;
    } catch (error: any) {
      logger.error('Error sending message:', error);
      throw error;
    }
  }

  /**
   * Get messages for a conversation
   */
  async getMessages(conversationId: string, limit: number = 50, before?: string) {
    try {
      const query: any = {
        conversationId,
        isDeleted: false,
      };

      if (before) {
        const beforeMessage = await Message.findOne({ messageId: before });
        if (beforeMessage) {
          query.createdAt = { $lt: beforeMessage.createdAt };
        }
      }

      const messages = await Message.find(query)
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      return messages.reverse(); // Return in ascending order
    } catch (error: any) {
      logger.error('Error getting messages:', error);
      throw error;
    }
  }

  /**
   * Mark messages as read
   */
  async markAsRead(conversationId: string, userId: string, messageIds: string[]) {
    try {
      await Message.updateMany(
        {
          messageId: { $in: messageIds },
          conversationId,
          'readBy.userId': { $ne: userId },
        },
        {
          $push: {
            readBy: {
              userId,
              readAt: new Date(),
            },
          },
        }
      );

      // Reset unread count for this user
      await Conversation.updateOne(
        { conversationId },
        {
          $set: {
            [`unreadCount.${userId}`]: 0,
          },
        }
      );

      logger.debug(`Marked ${messageIds.length} messages as read for user ${userId}`);
    } catch (error: any) {
      logger.error('Error marking messages as read:', error);
      throw error;
    }
  }

  /**
   * Edit a message
   */
  async editMessage(messageId: string, userId: string, newContent: string) {
    try {
      const message = await Message.findOne({ messageId });

      if (!message) {
        throw new Error('Message not found');
      }

      if (message.senderId !== userId) {
        throw new Error('Only the sender can edit this message');
      }

      if (message.isDeleted) {
        throw new Error('Cannot edit deleted message');
      }

      message.content = newContent;
      message.metadata = {
        ...message.metadata,
        editedAt: new Date(),
      };

      await message.save();

      logger.info(`Message edited: ${messageId}`);

      return message;
    } catch (error: any) {
      logger.error('Error editing message:', error);
      throw error;
    }
  }

  /**
   * Delete a message (soft delete)
   */
  async deleteMessage(messageId: string, userId: string) {
    try {
      const message = await Message.findOne({ messageId });

      if (!message) {
        throw new Error('Message not found');
      }

      if (message.senderId !== userId) {
        throw new Error('Only the sender can delete this message');
      }

      message.isDeleted = true;
      message.deletedAt = new Date();
      message.content = '[Message deleted]';

      await message.save();

      logger.info(`Message deleted: ${messageId}`);

      return message;
    } catch (error: any) {
      logger.error('Error deleting message:', error);
      throw error;
    }
  }

  /**
   * Add reaction to a message
   */
  async addReaction(messageId: string, userId: string, reaction: string) {
    try {
      const message = await Message.findOne({ messageId });

      if (!message) {
        throw new Error('Message not found');
      }

      // Remove existing reaction from this user
      message.reactions = message.reactions?.filter(r => r.userId !== userId) || [];

      // Add new reaction
      message.reactions.push({
        userId,
        reaction,
        createdAt: new Date(),
      });

      await message.save();

      logger.debug(`Reaction added to message ${messageId}`);

      return message;
    } catch (error: any) {
      logger.error('Error adding reaction:', error);
      throw error;
    }
  }

  /**
   * Remove reaction from a message
   */
  async removeReaction(messageId: string, userId: string) {
    try {
      const message = await Message.findOne({ messageId });

      if (!message) {
        throw new Error('Message not found');
      }

      message.reactions = message.reactions?.filter(r => r.userId !== userId) || [];

      await message.save();

      logger.debug(`Reaction removed from message ${messageId}`);

      return message;
    } catch (error: any) {
      logger.error('Error removing reaction:', error);
      throw error;
    }
  }

  /**
   * Update conversation's last message
   */
  private async updateConversationLastMessage(
    conversationId: string,
    content: string,
    senderId: string
  ) {
    await Conversation.updateOne(
      { conversationId },
      {
        $set: {
          lastMessage: {
            content,
            senderId,
            timestamp: new Date(),
          },
        },
      }
    );
  }

  /**
   * Increment unread count for participants (except sender)
   */
  private async incrementUnreadCount(conversationId: string, senderId: string) {
    const conversation = await Conversation.findOne({ conversationId });
    if (!conversation) return;

    const updates: any = {};
    conversation.participants.forEach(participantId => {
      if (participantId !== senderId) {
        const currentCount = conversation.unreadCount.get(participantId) || 0;
        updates[`unreadCount.${participantId}`] = currentCount + 1;
      }
    });

    if (Object.keys(updates).length > 0) {
      await Conversation.updateOne({ conversationId }, { $set: updates });
    }
  }

  /**
   * Search messages
   */
  async searchMessages(conversationId: string, query: string, limit: number = 20) {
    try {
      const messages = await Message.find({
        conversationId,
        content: { $regex: query, $options: 'i' },
        isDeleted: false,
      })
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean();

      return messages;
    } catch (error: any) {
      logger.error('Error searching messages:', error);
      throw error;
    }
  }
}

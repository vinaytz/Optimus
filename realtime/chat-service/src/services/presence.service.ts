import redisClient from '../config/redis';
import logger from '../config/logger';
import { OnlineUser, TypingIndicator } from '../types';

export class PresenceService {
  private readonly ONLINE_USER_PREFIX = 'online:user:';
  private readonly TYPING_PREFIX = 'typing:';
  private readonly ONLINE_EXPIRE_SECONDS = 300; // 5 minutes
  private readonly TYPING_EXPIRE_SECONDS = 10; // 10 seconds

  /**
   * Mark user as online
   */
  async setUserOnline(userId: string, socketId: string, name: string, role: string) {
    try {
      const key = `${this.ONLINE_USER_PREFIX}${userId}`;
      const userData: OnlineUser = {
        userId,
        socketId,
        name,
        role,
        lastSeen: new Date(),
      };

      await redisClient.setEx(key, this.ONLINE_EXPIRE_SECONDS, JSON.stringify(userData));

      logger.debug(`User ${userId} marked as online`);
    } catch (error: any) {
      logger.error('Error setting user online:', error);
    }
  }

  /**
   * Mark user as offline
   */
  async setUserOffline(userId: string) {
    try {
      const key = `${this.ONLINE_USER_PREFIX}${userId}`;
      await redisClient.del(key);

      logger.debug(`User ${userId} marked as offline`);
    } catch (error: any) {
      logger.error('Error setting user offline:', error);
    }
  }

  /**
   * Check if user is online
   */
  async isUserOnline(userId: string): Promise<boolean> {
    try {
      const key = `${this.ONLINE_USER_PREFIX}${userId}`;
      const exists = await redisClient.exists(key);
      return exists === 1;
    } catch (error: any) {
      logger.error('Error checking user online status:', error);
      return false;
    }
  }

  /**
   * Get online users
   */
  async getOnlineUsers(userIds: string[]): Promise<OnlineUser[]> {
    try {
      const onlineUsers: OnlineUser[] = [];

      for (const userId of userIds) {
        const key = `${this.ONLINE_USER_PREFIX}${userId}`;
        const data = await redisClient.get(key);

        if (data) {
          onlineUsers.push(JSON.parse(data));
        }
      }

      return onlineUsers;
    } catch (error: any) {
      logger.error('Error getting online users:', error);
      return [];
    }
  }

  /**
   * Get all online users
   */
  async getAllOnlineUsers(): Promise<OnlineUser[]> {
    try {
      const keys = await redisClient.keys(`${this.ONLINE_USER_PREFIX}*`);
      const onlineUsers: OnlineUser[] = [];

      for (const key of keys) {
        const data = await redisClient.get(key);
        if (data) {
          onlineUsers.push(JSON.parse(data));
        }
      }

      return onlineUsers;
    } catch (error: any) {
      logger.error('Error getting all online users:', error);
      return [];
    }
  }

  /**
   * Set user typing in a conversation
   */
  async setUserTyping(conversationId: string, userId: string, userName: string) {
    try {
      const key = `${this.TYPING_PREFIX}${conversationId}:${userId}`;
      const typingData: TypingIndicator = {
        conversationId,
        userId,
        userName,
        timestamp: new Date(),
      };

      await redisClient.setEx(key, this.TYPING_EXPIRE_SECONDS, JSON.stringify(typingData));

      logger.debug(`User ${userId} typing in conversation ${conversationId}`);
    } catch (error: any) {
      logger.error('Error setting user typing:', error);
    }
  }

  /**
   * Remove user typing indicator
   */
  async removeUserTyping(conversationId: string, userId: string) {
    try {
      const key = `${this.TYPING_PREFIX}${conversationId}:${userId}`;
      await redisClient.del(key);

      logger.debug(`User ${userId} stopped typing in conversation ${conversationId}`);
    } catch (error: any) {
      logger.error('Error removing user typing:', error);
    }
  }

  /**
   * Get users typing in a conversation
   */
  async getUsersTyping(conversationId: string): Promise<TypingIndicator[]> {
    try {
      const pattern = `${this.TYPING_PREFIX}${conversationId}:*`;
      const keys = await redisClient.keys(pattern);
      const typingUsers: TypingIndicator[] = [];

      for (const key of keys) {
        const data = await redisClient.get(key);
        if (data) {
          typingUsers.push(JSON.parse(data));
        }
      }

      return typingUsers;
    } catch (error: any) {
      logger.error('Error getting users typing:', error);
      return [];
    }
  }

  /**
   * Refresh user's online status (heartbeat)
   */
  async refreshOnlineStatus(userId: string) {
    try {
      const key = `${this.ONLINE_USER_PREFIX}${userId}`;
      const data = await redisClient.get(key);

      if (data) {
        const userData: OnlineUser = JSON.parse(data);
        userData.lastSeen = new Date();
        await redisClient.setEx(key, this.ONLINE_EXPIRE_SECONDS, JSON.stringify(userData));
      }
    } catch (error: any) {
      logger.error('Error refreshing online status:', error);
    }
  }
}

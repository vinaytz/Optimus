import { Server as SocketServer, Socket } from 'socket.io';
import { UserPayload } from '../types';
import { MessageService } from '../services/message.service';
import { ConversationService } from '../services/conversation.service';
import { PresenceService } from '../services/presence.service';
import logger from '../config/logger';

export class ChatSocketHandler {
  private io: SocketServer;
  private messageService: MessageService;
  private conversationService: ConversationService;
  private presenceService: PresenceService;

  constructor(io: SocketServer) {
    this.io = io;
    this.messageService = new MessageService();
    this.conversationService = new ConversationService();
    this.presenceService = new PresenceService();
  }

  public initialize(): void {
    this.io.on('connection', (socket: Socket) => {
      const user: UserPayload = socket.data.user;
      logger.info(`User connected: ${user.userId} (${user.email})`);

      // Set user online
      this.presenceService.setUserOnline(
        user.userId,
        socket.id,
        user.name || user.email,
        user.role
      );

      // Join user's personal room for direct messaging
      socket.join(`user:${user.userId}`);

      // Event handlers
      this.handleJoinConversation(socket);
      this.handleLeaveConversation(socket);
      this.handleSendMessage(socket);
      this.handleEditMessage(socket);
      this.handleDeleteMessage(socket);
      this.handleMarkAsRead(socket);
      this.handleTyping(socket);
      this.handleStopTyping(socket);
      this.handleAddReaction(socket);
      this.handleRemoveReaction(socket);
      this.handleGetOnlineUsers(socket);

      // Disconnect handler
      socket.on('disconnect', async () => {
        await this.presenceService.setUserOffline(user.userId);
        logger.info(`User disconnected: ${user.userId}`);
      });
    });
  }

  /**
   * Join a conversation (room or direct)
   */
  private handleJoinConversation(socket: Socket): void {
    socket.on('join-conversation', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId } = data;

        // Verify conversation exists and user is participant
        const conversation = await this.conversationService.getConversation(conversationId);

        if (!conversation.participants.includes(user.userId)) {
          throw new Error('You are not a participant of this conversation');
        }

        // Join room
        socket.join(`conversation:${conversationId}`);

        // Get recent messages
        const messages = await this.messageService.getMessages(conversationId, 50);

        // Get online participants
        const onlineUsers = await this.presenceService.getOnlineUsers(
          conversation.participants
        );

        // Get unread count
        const unreadCount = await this.conversationService.getUnreadCount(
          conversationId,
          user.userId
        );

        socket.emit('conversation-joined', {
          conversationId,
          conversation: {
            conversationId: conversation.conversationId,
            type: conversation.type,
            name: conversation.name,
            participants: conversation.participants,
            metadata: conversation.metadata,
          },
          messages,
          onlineUsers,
          unreadCount,
        });

        // Notify others that user joined
        socket.to(`conversation:${conversationId}`).emit('user-joined-conversation', {
          conversationId,
          userId: user.userId,
          userName: user.name || user.email,
        });

        logger.debug(`User ${user.userId} joined conversation ${conversationId}`);

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error joining conversation:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Leave a conversation
   */
  private handleLeaveConversation(socket: Socket): void {
    socket.on('leave-conversation', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId } = data;

        socket.leave(`conversation:${conversationId}`);

        // Notify others that user left
        socket.to(`conversation:${conversationId}`).emit('user-left-conversation', {
          conversationId,
          userId: user.userId,
        });

        socket.emit('conversation-left', { conversationId });

        logger.debug(`User ${user.userId} left conversation ${conversationId}`);

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error leaving conversation:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Send a message
   */
  private handleSendMessage(socket: Socket): void {
    socket.on('send-message', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId, content, type, metadata } = data;

        // Send message
        const message = await this.messageService.sendMessage({
          conversationId,
          senderId: user.userId,
          senderName: user.name || user.email,
          senderRole: user.role,
          content,
          type: type || 'text',
          metadata,
        });

        // Broadcast to conversation
        this.io.to(`conversation:${conversationId}`).emit('new-message', {
          message: {
            messageId: message.messageId,
            conversationId: message.conversationId,
            senderId: message.senderId,
            senderName: message.senderName,
            senderRole: message.senderRole,
            content: message.content,
            type: message.type,
            metadata: message.metadata,
            readBy: message.readBy,
            reactions: message.reactions,
            createdAt: message.createdAt,
          },
        });

        // Send notifications to offline users
        // (This would integrate with a notification service)

        if (callback) callback({ success: true, messageId: message.messageId });
      } catch (error: any) {
        logger.error('Error sending message:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Edit a message
   */
  private handleEditMessage(socket: Socket): void {
    socket.on('edit-message', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { messageId, content } = data;

        const message = await this.messageService.editMessage(messageId, user.userId, content);

        // Broadcast to conversation
        this.io.to(`conversation:${message.conversationId}`).emit('message-edited', {
          messageId: message.messageId,
          content: message.content,
          editedAt: message.metadata?.editedAt,
        });

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error editing message:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Delete a message
   */
  private handleDeleteMessage(socket: Socket): void {
    socket.on('delete-message', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { messageId } = data;

        const message = await this.messageService.deleteMessage(messageId, user.userId);

        // Broadcast to conversation
        this.io.to(`conversation:${message.conversationId}`).emit('message-deleted', {
          messageId: message.messageId,
          deletedAt: message.deletedAt,
        });

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error deleting message:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Mark messages as read
   */
  private handleMarkAsRead(socket: Socket): void {
    socket.on('mark-as-read', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId, messageIds } = data;

        await this.messageService.markAsRead(conversationId, user.userId, messageIds);

        // Notify conversation about read receipts
        this.io.to(`conversation:${conversationId}`).emit('messages-read', {
          conversationId,
          userId: user.userId,
          messageIds,
          readAt: new Date(),
        });

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error marking as read:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * User is typing
   */
  private handleTyping(socket: Socket): void {
    socket.on('typing', async (data: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId } = data;

        await this.presenceService.setUserTyping(
          conversationId,
          user.userId,
          user.name || user.email
        );

        // Broadcast to others in conversation
        socket.to(`conversation:${conversationId}`).emit('user-typing', {
          conversationId,
          userId: user.userId,
          userName: user.name || user.email,
        });
      } catch (error: any) {
        logger.error('Error handling typing:', error);
      }
    });
  }

  /**
   * User stopped typing
   */
  private handleStopTyping(socket: Socket): void {
    socket.on('stop-typing', async (data: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { conversationId } = data;

        await this.presenceService.removeUserTyping(conversationId, user.userId);

        // Broadcast to others in conversation
        socket.to(`conversation:${conversationId}`).emit('user-stopped-typing', {
          conversationId,
          userId: user.userId,
        });
      } catch (error: any) {
        logger.error('Error handling stop typing:', error);
      }
    });
  }

  /**
   * Add reaction to message
   */
  private handleAddReaction(socket: Socket): void {
    socket.on('add-reaction', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { messageId, reaction } = data;

        const message = await this.messageService.addReaction(
          messageId,
          user.userId,
          reaction
        );

        // Broadcast to conversation
        this.io.to(`conversation:${message.conversationId}`).emit('reaction-added', {
          messageId,
          userId: user.userId,
          reaction,
        });

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error adding reaction:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Remove reaction from message
   */
  private handleRemoveReaction(socket: Socket): void {
    socket.on('remove-reaction', async (data: any, callback?: any) => {
      try {
        const user: UserPayload = socket.data.user;
        const { messageId } = data;

        const message = await this.messageService.removeReaction(messageId, user.userId);

        // Broadcast to conversation
        this.io.to(`conversation:${message.conversationId}`).emit('reaction-removed', {
          messageId,
          userId: user.userId,
        });

        if (callback) callback({ success: true });
      } catch (error: any) {
        logger.error('Error removing reaction:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }

  /**
   * Get online users
   */
  private handleGetOnlineUsers(socket: Socket): void {
    socket.on('get-online-users', async (data: any, callback?: any) => {
      try {
        const { conversationId } = data;

        const conversation = await this.conversationService.getConversation(conversationId);
        const onlineUsers = await this.presenceService.getOnlineUsers(
          conversation.participants
        );

        socket.emit('online-users', {
          conversationId,
          users: onlineUsers,
        });

        if (callback) callback({ success: true, users: onlineUsers });
      } catch (error: any) {
        logger.error('Error getting online users:', error);
        socket.emit('error', { message: error.message });
        if (callback) callback({ success: false, error: error.message });
      }
    });
  }
}

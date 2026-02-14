import { Request, Response } from 'express';
import { MessageService } from '../services/message.service';
import logger from '../config/logger';

const messageService = new MessageService();

/**
 * Get messages for a conversation
 * GET /api/messages/:conversationId
 */
export const getMessages = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { limit = '50', before } = req.query;

    const messages = await messageService.getMessages(
      conversationId,
      parseInt(limit as string),
      before as string
    );

    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error: any) {
    logger.error('Error getting messages:', error);
    res.status(500).json({ message: error.message || 'Failed to get messages' });
  }
};

/**
 * Search messages in a conversation
 * GET /api/messages/:conversationId/search
 */
export const searchMessages = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { q, limit = '20' } = req.query;

    if (!q) {
      return res.status(400).json({ message: 'Search query required' });
    }

    const messages = await messageService.searchMessages(
      conversationId,
      q as string,
      parseInt(limit as string)
    );

    res.status(200).json({
      success: true,
      data: messages,
    });
  } catch (error: any) {
    logger.error('Error searching messages:', error);
    res.status(500).json({ message: error.message || 'Failed to search messages' });
  }
};

/**
 * Send a message (via REST API - alternative to WebSocket)
 * POST /api/messages/:conversationId
 */
export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { content, type, metadata } = req.body;
    const user = req.user!;

    if (!content) {
      return res.status(400).json({ message: 'Message content required' });
    }

    const message = await messageService.sendMessage({
      conversationId,
      senderId: user.userId,
      senderName: user.name || user.email,
      senderRole: user.role,
      content,
      type: type || 'text',
      metadata,
    });

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: message,
    });
  } catch (error: any) {
    logger.error('Error sending message:', error);
    res.status(500).json({ message: error.message || 'Failed to send message' });
  }
};

/**
 * Edit a message
 * PUT /api/messages/:messageId
 */
export const editMessage = async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    const user = req.user!;

    if (!content) {
      return res.status(400).json({ message: 'Message content required' });
    }

    const message = await messageService.editMessage(messageId, user.userId, content);

    res.status(200).json({
      success: true,
      message: 'Message edited successfully',
      data: message,
    });
  } catch (error: any) {
    logger.error('Error editing message:', error);
    res.status(500).json({ message: error.message || 'Failed to edit message' });
  }
};

/**
 * Delete a message
 * DELETE /api/messages/:messageId
 */
export const deleteMessage = async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const user = req.user!;

    await messageService.deleteMessage(messageId, user.userId);

    res.status(200).json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error: any) {
    logger.error('Error deleting message:', error);
    res.status(500).json({ message: error.message || 'Failed to delete message' });
  }
};

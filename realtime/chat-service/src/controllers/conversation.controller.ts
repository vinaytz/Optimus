import { Request, Response } from 'express';
import { ConversationService } from '../services/conversation.service';
import logger from '../config/logger';

const conversationService = new ConversationService();

/**
 * Create a room conversation
 * POST /api/conversations/room
 */
export const createRoomConversation = async (req: Request, res: Response) => {
  try {
    const { classId, roomId, name, participants, metadata } = req.body;
    const user = req.user!;

    // Only teachers can create room conversations
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can create room conversations' });
    }

    if (!classId || !name || !participants) {
      return res.status(400).json({ message: 'classId, name, and participants required' });
    }

    const conversation = await conversationService.createRoomConversation({
      classId,
      roomId,
      name,
      createdBy: user.userId,
      participants,
      metadata,
    });

    res.status(201).json({
      success: true,
      message: 'Room conversation created successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error creating room conversation:', error);
    res.status(500).json({ message: error.message || 'Failed to create conversation' });
  }
};

/**
 * Create a direct conversation
 * POST /api/conversations/direct
 */
export const createDirectConversation = async (req: Request, res: Response) => {
  try {
    const { userId: targetUserId } = req.body;
    const user = req.user!;

    if (!targetUserId) {
      return res.status(400).json({ message: 'Target userId required' });
    }

    if (targetUserId === user.userId) {
      return res.status(400).json({ message: 'Cannot create conversation with yourself' });
    }

    const conversation = await conversationService.createDirectConversation(
      user.userId,
      targetUserId
    );

    res.status(201).json({
      success: true,
      message: 'Direct conversation created successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error creating direct conversation:', error);
    res.status(500).json({ message: error.message || 'Failed to create conversation' });
  }
};

/**
 * Get user's conversations
 * GET /api/conversations
 */
export const getUserConversations = async (req: Request, res: Response) => {
  try {
    const user = req.user!;

    const conversations = await conversationService.getUserConversations(user.userId);

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error: any) {
    logger.error('Error getting conversations:', error);
    res.status(500).json({ message: error.message || 'Failed to get conversations' });
  }
};

/**
 * Get conversation details
 * GET /api/conversations/:conversationId
 */
export const getConversation = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const user = req.user!;

    const conversation = await conversationService.getConversation(conversationId);

    // Check if user is participant
    if (!conversation.participants.includes(user.userId)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.status(200).json({
      success: true,
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error getting conversation:', error);
    res.status(500).json({ message: error.message || 'Failed to get conversation' });
  }
};

/**
 * Get conversations for a class
 * GET /api/class/:classId/conversations
 */
export const getClassConversations = async (req: Request, res: Response) => {
  try {
    const { classId } = req.params;

    const conversations = await conversationService.getClassConversations(classId);

    res.status(200).json({
      success: true,
      data: conversations,
    });
  } catch (error: any) {
    logger.error('Error getting class conversations:', error);
    res.status(500).json({ message: error.message || 'Failed to get conversations' });
  }
};

/**
 * Add participants to a conversation
 * POST /api/conversations/:conversationId/participants
 */
export const addParticipants = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { userIds } = req.body;
    const user = req.user!;

    // Only teachers can add participants
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can add participants' });
    }

    if (!userIds || !Array.isArray(userIds)) {
      return res.status(400).json({ message: 'userIds array required' });
    }

    const conversation = await conversationService.addParticipants(conversationId, userIds);

    res.status(200).json({
      success: true,
      message: 'Participants added successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error adding participants:', error);
    res.status(500).json({ message: error.message || 'Failed to add participants' });
  }
};

/**
 * Remove participant from conversation
 * DELETE /api/conversations/:conversationId/participants/:userId
 */
export const removeParticipant = async (req: Request, res: Response) => {
  try {
    const { conversationId, userId: targetUserId } = req.params;
    const user = req.user!;

    // Only teachers can remove participants (or users can remove themselves)
    if (user.role !== 'teacher' && targetUserId !== user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const conversation = await conversationService.removeParticipant(
      conversationId,
      targetUserId
    );

    res.status(200).json({
      success: true,
      message: 'Participant removed successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error removing participant:', error);
    res.status(500).json({ message: error.message || 'Failed to remove participant' });
  }
};

/**
 * Update conversation
 * PATCH /api/conversations/:conversationId
 */
export const updateConversation = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const { name, metadata } = req.body;
    const user = req.user!;

    // Only teachers can update conversations
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can update conversations' });
    }

    const conversation = await conversationService.updateConversation(conversationId, {
      name,
      metadata,
    });

    res.status(200).json({
      success: true,
      message: 'Conversation updated successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error updating conversation:', error);
    res.status(500).json({ message: error.message || 'Failed to update conversation' });
  }
};

/**
 * Archive conversation
 * POST /api/conversations/:conversationId/archive
 */
export const archiveConversation = async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;
    const user = req.user!;

    // Only teachers can archive conversations
    if (user.role !== 'teacher') {
      return res.status(403).json({ message: 'Only teachers can archive conversations' });
    }

    const conversation = await conversationService.archiveConversation(conversationId);

    res.status(200).json({
      success: true,
      message: 'Conversation archived successfully',
      data: conversation,
    });
  } catch (error: any) {
    logger.error('Error archiving conversation:', error);
    res.status(500).json({ message: error.message || 'Failed to archive conversation' });
  }
};

import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import * as conversationController from '../controllers/conversation.controller';

const router = Router();

router.use(authenticateToken);

// Create room conversation
router.post('/room', conversationController.createRoomConversation);

// Create direct conversation
router.post('/direct', conversationController.createDirectConversation);

// Get user's conversations
router.get('/', conversationController.getUserConversations);

// Get conversation details
router.get('/:conversationId', conversationController.getConversation);

// Update conversation
router.patch('/:conversationId', conversationController.updateConversation);

// Add participants
router.post('/:conversationId/participants', conversationController.addParticipants);

// Remove participant
router.delete(
  '/:conversationId/participants/:userId',
  conversationController.removeParticipant
);

// Archive conversation
router.post('/:conversationId/archive', conversationController.archiveConversation);

export default router;

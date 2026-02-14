import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import * as messageController from '../controllers/message.controller';

const router = Router();

router.use(authenticateToken);

// Get messages for a conversation
router.get('/:conversationId', messageController.getMessages);

// Search messages
router.get('/:conversationId/search', messageController.searchMessages);

// Send a message (REST alternative to WebSocket)
router.post('/:conversationId', messageController.sendMessage);

// Edit a message
router.put('/:messageId', messageController.editMessage);

// Delete a message
router.delete('/:messageId', messageController.deleteMessage);

export default router;

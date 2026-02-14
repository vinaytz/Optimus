import { Router } from 'express';
import conversationRoutes from './conversation.routes';
import messageRoutes from './message.routes';
import * as conversationController from '../controllers/conversation.controller';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'chat-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  });
});

// Main routes
router.use('/conversations', conversationRoutes);
router.use('/messages', messageRoutes);

// Class-related routes
router.get('/class/:classId/conversations', conversationController.getClassConversations);

export default router;

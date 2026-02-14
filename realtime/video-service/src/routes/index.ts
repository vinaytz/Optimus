import { Router } from 'express';
import roomRoutes from './room.routes';
import classRoutes from './class.routes';
import { getStats } from '../controllers/room.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Video service is running',
    timestamp: new Date().toISOString(),
  });
});

// Stats (protected)
router.get('/stats', authenticateToken, getStats);

// Route groups
router.use('/rooms', roomRoutes);
router.use('/classes', classRoutes);

export default router;

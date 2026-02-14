import { Router } from 'express';
import roomRoutes from './room.routes';
import snapshotRoutes from './snapshot.routes';
import classRoutes from './class.routes';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Whiteboard service is running',
    timestamp: new Date().toISOString(),
  });
});

// Route groups
router.use('/rooms', roomRoutes);
router.use('/snapshots', snapshotRoutes);
router.use('/classes', classRoutes);

export default router;

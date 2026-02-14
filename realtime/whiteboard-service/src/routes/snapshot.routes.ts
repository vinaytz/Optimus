import { Router } from 'express';
import {
  getLatestSnapshot,
  getSnapshotHistory,
  getSnapshotByVersion,
} from '../controllers/snapshot.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

// Get latest snapshot
router.get('/:roomId/latest', authenticateToken, getLatestSnapshot);

// Get snapshot history
router.get('/:roomId/history', authenticateToken, getSnapshotHistory);

// Get specific snapshot by version
router.get('/:roomId/version/:version', authenticateToken, getSnapshotByVersion);

export default router;

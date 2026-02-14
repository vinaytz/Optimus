import { Router } from 'express';
import {
  createRoom,
  getRoomDetails,
  endRoom,
  updateRoomSettings,
  getParticipantLogs,
} from '../controllers/room.controller';
import { authenticateToken, authorizeRole } from '../middleware/auth.middleware';

const router = Router();

// Create a new room (teacher only)
router.post('/', authenticateToken, authorizeRole('teacher'), createRoom);

// Get room details
router.get('/:roomId', authenticateToken, getRoomDetails);

// End a room (teacher only)
router.post('/:roomId/end', authenticateToken, authorizeRole('teacher'), endRoom);

// Update room settings (teacher only)
router.put('/:roomId/settings', authenticateToken, authorizeRole('teacher'), updateRoomSettings);

// Get participant logs
router.get('/:roomId/participants/logs', authenticateToken, getParticipantLogs);

export default router;

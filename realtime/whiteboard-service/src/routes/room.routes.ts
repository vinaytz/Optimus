import { Router } from 'express';
import {
  createRoom,
  getRoomDetails,
  updatePermission,
  endRoom,
  getParticipants,
  getClassRooms,
} from '../controllers/room.controller';
import { authenticateToken, authorizeRole } from '../middleware/auth.middleware';

const router = Router();

// Create a new room (teacher only)
router.post('/', authenticateToken, authorizeRole('teacher'), createRoom);

// Get room details
router.get('/:roomId', authenticateToken, getRoomDetails);

// Update user permission (teacher only)
router.put('/:roomId/permissions', authenticateToken, authorizeRole('teacher'), updatePermission);

// End a room (teacher only)
router.post('/:roomId/end', authenticateToken, authorizeRole('teacher'), endRoom);

// Get active participants
router.get('/:roomId/participants', authenticateToken, getParticipants);

export default router;

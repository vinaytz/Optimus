import { Router } from 'express';
import { getClassRooms } from '../controllers/room.controller';

const router = Router();

// Get rooms for a class
router.get('/:classId/rooms', getClassRooms);

export default router;

import { Router } from 'express';
import WhiteboardRoom from '../models/whiteboard-room.model';

const router = Router();

// Get rooms for a specific class
router.get('/:classId/rooms', async (req, res) => {
  try {
    const { classId } = req.params;
    const { active } = req.query;

    const query: any = { classId };
    if (active === 'true') {
      query.isActive = true;
    }

    const rooms = await WhiteboardRoom.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: rooms.map(room => ({
        roomId: room.roomId,
        classId: room.classId,
        teacherId: room.teacherId,
        teacherName: room.teacherName,
        isActive: room.isActive,
        participantCount: room.participants.filter(p => p.isActive).length,
        createdAt: room.createdAt,
        endedAt: room.endedAt,
      })),
    });
  } catch (error: any) {
    res.status(500).json({ message: error.message || 'Failed to get class rooms' });
  }
});

export default router;

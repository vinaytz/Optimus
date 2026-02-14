import { Request, Response } from 'express';
import { SnapshotService } from '../services/snapshot.service';
import logger from '../config/logger';

const snapshotService = new SnapshotService();

/**
 * Get latest snapshot for a room
 * GET /api/snapshots/:roomId/latest
 */
export const getLatestSnapshot = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    const snapshot = await snapshotService.getLatestSnapshot(roomId);

    if (!snapshot) {
      return res.status(404).json({ message: 'No snapshot found' });
    }

    res.status(200).json({
      success: true,
      data: {
        roomId: snapshot.roomId,
        classId: snapshot.classId,
        version: snapshot.version,
        snapshot: snapshot.snapshot,
        createdBy: snapshot.createdBy,
        createdAt: snapshot.createdAt,
        metadata: snapshot.metadata,
      },
    });
  } catch (error: any) {
    logger.error('Error getting latest snapshot:', error);
    res.status(500).json({ message: error.message || 'Failed to get snapshot' });
  }
};

/**
 * Get snapshot history for a room
 * GET /api/snapshots/:roomId/history
 */
export const getSnapshotHistory = async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const limit = parseInt(req.query.limit as string) || 10;

    const snapshots = await snapshotService.getSnapshotHistory(roomId, limit);

    res.status(200).json({
      success: true,
      data: snapshots.map(s => ({
        roomId: s.roomId,
        classId: s.classId,
        version: s.version,
        createdBy: s.createdBy,
        createdAt: s.createdAt,
        metadata: s.metadata,
      })),
    });
  } catch (error: any) {
    logger.error('Error getting snapshot history:', error);
    res.status(500).json({ message: error.message || 'Failed to get snapshot history' });
  }
};

/**
 * Get specific snapshot by version
 * GET /api/snapshots/:roomId/version/:version
 */
export const getSnapshotByVersion = async (req: Request, res: Response) => {
  try {
    const { roomId, version } = req.params;

    const snapshot = await snapshotService.getSnapshotByVersion(roomId, parseInt(version));

    if (!snapshot) {
      return res.status(404).json({ message: 'Snapshot not found' });
    }

    res.status(200).json({
      success: true,
      data: {
        roomId: snapshot.roomId,
        classId: snapshot.classId,
        version: snapshot.version,
        snapshot: snapshot.snapshot,
        createdBy: snapshot.createdBy,
        createdAt: snapshot.createdAt,
        metadata: snapshot.metadata,
      },
    });
  } catch (error: any) {
    logger.error('Error getting snapshot by version:', error);
    res.status(500).json({ message: error.message || 'Failed to get snapshot' });
  }
};

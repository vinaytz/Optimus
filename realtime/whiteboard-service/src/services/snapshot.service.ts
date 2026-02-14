import WhiteboardSnapshot, { IWhiteboardSnapshot } from '../models/whiteboard-snapshot.model';
import logger from '../config/logger';
import { config } from '../config';

export class SnapshotService {
  /**
   * Save a whiteboard snapshot
   */
  async saveSnapshot(
    roomId: string,
    classId: string,
    snapshot: any,
    createdBy: string,
    metadata?: any
  ): Promise<IWhiteboardSnapshot> {
    try {
      // Get the latest version
      const latestSnapshot = await WhiteboardSnapshot.findOne({ roomId })
        .sort({ version: -1 })
        .limit(1);

      const version = latestSnapshot ? latestSnapshot.version + 1 : 1;

      // Create new snapshot
      const newSnapshot = await WhiteboardSnapshot.create({
        roomId,
        classId,
        snapshot,
        version,
        createdBy,
        metadata: metadata || {},
      });

      logger.info(`Snapshot saved: version ${version} for room ${roomId}`);

      // Clean old snapshots (keep only last N)
      await this.cleanOldSnapshots(roomId);

      return newSnapshot;
    } catch (error) {
      logger.error('Error saving snapshot:', error);
      throw error;
    }
  }

  /**
   * Get the latest snapshot for a room
   */
  async getLatestSnapshot(roomId: string): Promise<IWhiteboardSnapshot | null> {
    try {
      const snapshot = await WhiteboardSnapshot.findOne({ roomId })
        .sort({ version: -1 })
        .limit(1);

      return snapshot;
    } catch (error) {
      logger.error('Error getting latest snapshot:', error);
      return null;
    }
  }

  /**
   * Get snapshot history for a room
   */
  async getSnapshotHistory(roomId: string, limit: number = 10): Promise<IWhiteboardSnapshot[]> {
    try {
      const snapshots = await WhiteboardSnapshot.find({ roomId })
        .sort({ version: -1 })
        .limit(limit);

      return snapshots;
    } catch (error) {
      logger.error('Error getting snapshot history:', error);
      return [];
    }
  }

  /**
   * Get a specific snapshot by version
   */
  async getSnapshotByVersion(roomId: string, version: number): Promise<IWhiteboardSnapshot | null> {
    try {
      const snapshot = await WhiteboardSnapshot.findOne({ roomId, version });
      return snapshot;
    } catch (error) {
      logger.error('Error getting snapshot by version:', error);
      return null;
    }
  }

  /**
   * Clean old snapshots (keep only the last N snapshots)
   */
  private async cleanOldSnapshots(roomId: string): Promise<void> {
    try {
      const maxSnapshots = config.maxHistorySnapshots;

      // Get all snapshots for this room
      const snapshots = await WhiteboardSnapshot.find({ roomId })
        .sort({ version: -1 })
        .select('_id version');

      // If we have more than max, delete the oldest ones
      if (snapshots.length > maxSnapshots) {
        const toDelete = snapshots.slice(maxSnapshots);
        const idsToDelete = toDelete.map(s => s._id);

        await WhiteboardSnapshot.deleteMany({ _id: { $in: idsToDelete } });

        logger.info(`Cleaned ${idsToDelete.length} old snapshots for room ${roomId}`);
      }
    } catch (error) {
      logger.error('Error cleaning old snapshots:', error);
    }
  }

  /**
   * Delete all snapshots for a room
   */
  async deleteRoomSnapshots(roomId: string): Promise<void> {
    try {
      await WhiteboardSnapshot.deleteMany({ roomId });
      logger.info(`Deleted all snapshots for room ${roomId}`);
    } catch (error) {
      logger.error('Error deleting room snapshots:', error);
      throw error;
    }
  }
}

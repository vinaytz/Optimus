import dotenv from 'dotenv';

dotenv.config();

export const config = {
  port: process.env.PORT || 3007,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/whiteboard_db',
  redisHost: process.env.REDIS_HOST || 'localhost',
  redisPort: parseInt(process.env.REDIS_PORT || '6379'),
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  maxRoomSize: parseInt(process.env.MAX_ROOM_SIZE || '100'),
  snapshotIntervalMs: parseInt(process.env.SNAPSHOT_INTERVAL_MS || '60000'),
  maxHistorySnapshots: parseInt(process.env.MAX_HISTORY_SNAPSHOTS || '50'),
};

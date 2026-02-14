import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '3006'),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/chat_db',

  // Redis
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  // Chat Settings
  maxMessageLength: parseInt(process.env.MAX_MESSAGE_LENGTH || '5000'),
  maxFileSizeMB: parseInt(process.env.MAX_FILE_SIZE_MB || '10'),
  messageRetentionDays: parseInt(process.env.MESSAGE_RETENTION_DAYS || '90'),
};

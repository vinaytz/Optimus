import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Server
  port: parseInt(process.env.PORT || '4000'),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Auth
  jwtSecret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',

  // CORS
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 min
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),

  // Service URLs
  services: {
    auth: process.env.AUTH_SERVICE_URL || 'http://localhost:4001',
    org: process.env.ORG_SERVICE_URL || 'http://localhost:4002',
    class: process.env.CLASS_SERVICE_URL || 'http://localhost:4003',
    payment: process.env.PAYMENT_SERVICE_URL || 'http://localhost:4004',
    notification: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4005',
    whiteboard: process.env.WHITEBOARD_SERVICE_URL || 'http://localhost:3007',
    video: process.env.VIDEO_SERVICE_URL || 'http://localhost:3005',
    chat: process.env.CHAT_SERVICE_URL || 'http://localhost:3006',
  },
};

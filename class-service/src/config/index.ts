import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "4003", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGODB_URI || "",
  redisUrl: process.env.REDIS_URL || "",
  jwtSecret: process.env.JWT_SECRET || "",

  // Sibling service URLs
  authServiceUrl: process.env.AUTH_SERVICE_URL || "http://localhost:4001",
  orgServiceUrl: process.env.ORG_SERVICE_URL || "http://localhost:4002",
  whiteboardServiceUrl:
    process.env.WHITEBOARD_SERVICE_URL || "http://localhost:3007",
  videoServiceUrl: process.env.VIDEO_SERVICE_URL || "http://localhost:3005",
  chatServiceUrl: process.env.CHAT_SERVICE_URL || "http://localhost:3006",

  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
};

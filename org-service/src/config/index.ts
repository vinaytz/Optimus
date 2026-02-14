import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "4002", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/rc-org-service",
  redisUrl: process.env.REDIS_URL || "redis://localhost:6379",
  jwtSecret: process.env.JWT_SECRET || "change-me",
  authServiceUrl: process.env.AUTH_SERVICE_URL || "http://localhost:4001",
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
};

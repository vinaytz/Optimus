import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "4004", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGODB_URI || "",
  redisUrl: process.env.REDIS_URL || "",
  jwtSecret: process.env.JWT_SECRET || "",

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID || "",
    keySecret: process.env.RAZORPAY_KEY_SECRET || "",
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  },

  orgServiceUrl: process.env.ORG_SERVICE_URL || "http://localhost:4002",
  classServiceUrl: process.env.CLASS_SERVICE_URL || "http://localhost:4003",
  notificationServiceUrl:
    process.env.NOTIFICATION_SERVICE_URL || "http://localhost:4005",

  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
};

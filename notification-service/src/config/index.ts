import dotenv from "dotenv";
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "4005", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  mongoUri: process.env.MONGODB_URI || "",
  redisUrl: process.env.REDIS_URL || "",
  rabbitmqUrl: process.env.RABBITMQ_URL || "",
  jwtSecret: process.env.JWT_SECRET || "",

  smtp: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: parseInt(process.env.SMTP_PORT || "587", 10),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "Remote Classroom <noreply@remoteclassroom.com>",
  },

  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
};

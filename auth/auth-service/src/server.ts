import dotenv from "dotenv";
dotenv.config();

import app from "./app";
import { connectDB } from "./config/db";
import { connectRabbitMQ } from "./config/rabbitmq";
import redisClient from "./config/redis";

const PORT = process.env.PORT || 4001;

const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Connect to RabbitMQ
    await connectRabbitMQ();

    // Redis connection is auto-initialized (by import)
    // Verify Redis connection
    await redisClient.ping();
    
    app.listen(PORT, () => {
      console.log(`Auth service running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();

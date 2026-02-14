import app from "./app";
import { config } from "./config";
import { connectDB } from "./config/db";
import { connectRabbitMQ, closeRabbitMQ } from "./services/rabbitmq.service";
import logger from "./config/logger";

const start = async (): Promise<void> => {
  await connectDB();
  await connectRabbitMQ();

  const server = app.listen(config.port, () => {
    logger.info(`Notification service running on port ${config.port}`);
  });

  // Graceful shutdown
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down...`);
    server.close(async () => {
      await closeRabbitMQ();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
};

start().catch((err) => {
  logger.error("Failed to start notification service:", err);
  process.exit(1);
});

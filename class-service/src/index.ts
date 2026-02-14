import app from "./app";
import { config } from "./config";
import { connectDB } from "./config/db";
import logger from "./config/logger";

const startServer = async () => {
  try {
    await connectDB();
    logger.info("Connected to MongoDB");

    const server = app.listen(config.port, () => {
      logger.info(`Class service running on port ${config.port}`);
      logger.info(`Health check: http://localhost:${config.port}/api/health`);
    });

    /* Graceful shutdown */
    const shutdown = async (signal: string) => {
      logger.info(`${signal} received — shutting down gracefully`);
      server.close(() => {
        logger.info("HTTP server closed");
        process.exit(0);
      });
      setTimeout(() => {
        logger.error("Forced shutdown after timeout");
        process.exit(1);
      }, 10_000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.error("Failed to start class service:", error);
    process.exit(1);
  }
};

startServer();

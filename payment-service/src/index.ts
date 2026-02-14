import app from "./app";
import { config } from "./config";
import { connectDB } from "./config/db";
import logger from "./config/logger";

const startServer = async () => {
  try {
    await connectDB();
    const server = app.listen(config.port, () => {
      logger.info(`Payment service running on port ${config.port}`);
      logger.info(`Health: http://localhost:${config.port}/api/health`);
    });

    const shutdown = (sig: string) => {
      logger.info(`${sig} received — shutting down`);
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(1), 10_000);
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    logger.error("Failed to start payment service:", error);
    process.exit(1);
  }
};

startServer();

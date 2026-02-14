import dotenv from "dotenv";
dotenv.config();

import { connectRabbitMQ, closeRabbitMQ } from "./config/rabbitmq";
import { startEmailConsumer } from "./consumers/email.consumer";

const SERVICE_NAME = process.env.SERVICE_NAME || "email-service";

async function startServer() {
  try {
    console.log("========================================");
    console.log(`🚀 Starting ${SERVICE_NAME}...`);
    console.log("========================================\n");

    // Validate environment variables
    if (!process.env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is not set in .env file");
    }

    if (!process.env.RABBITMQ_URL) {
      throw new Error("RABBITMQ_URL is not set in .env file");
    }

    // Connect to RabbitMQ
    console.log("🔌 Connecting to RabbitMQ...");
    await connectRabbitMQ();

    // Start consuming email queue
    console.log("📬 Starting email consumer...");
    await startEmailConsumer();

    console.log("\n========================================");
    console.log(`✅ ${SERVICE_NAME} is running!`);
    console.log("========================================\n");
  } catch (error) {
    console.error("\n❌ Failed to start server:", error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n\n🛑 Shutting down gracefully...");
  await closeRabbitMQ();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n\n🛑 Shutting down gracefully...");
  await closeRabbitMQ();
  process.exit(0);
});

// Start the server
startServer();

import amqplib from "amqplib";
import { config } from "../config";
import logger from "../config/logger";
import { EmailLog } from "../models/email-log.model";
import { sendEmail } from "./email.service";
import { notificationService } from "./notification.service";

const QUEUE_NAME = "email_queue";
let connection: any = null;
let channel: any = null;

interface EmailMessage {
  to: string;
  subject: string;
  template: string;
  body: string;
  metadata?: Record<string, any>;
  userId?: string;
  notificationType?: string;
  notificationTitle?: string;
}

export const connectRabbitMQ = async (): Promise<void> => {
  try {
    connection = await amqplib.connect(config.rabbitmqUrl);
    channel = await connection.createChannel();
    await channel.assertQueue(QUEUE_NAME, { durable: true });
    await channel.prefetch(5);
    logger.info(`RabbitMQ connected, consuming queue: ${QUEUE_NAME}`);

    channel.consume(QUEUE_NAME, async (msg: any) => {
      if (!msg) return;
      try {
        const payload: EmailMessage = JSON.parse(msg.content.toString());
        logger.debug("Processing email message", { to: payload.to, subject: payload.subject });

        // Log in DB
        const emailLog = await EmailLog.create({
          to: payload.to,
          subject: payload.subject,
          template: payload.template || "generic",
          body: payload.body,
          status: "queued",
          metadata: payload.metadata,
        });

        // Send email
        await sendEmail(payload.to, payload.subject, payload.body);

        emailLog.status = "sent";
        emailLog.sentAt = new Date();
        emailLog.attempts += 1;
        await emailLog.save();

        // Create in-app notification too if userId given
        if (payload.userId && payload.notificationType) {
          await notificationService.create({
            userId: payload.userId,
            type: payload.notificationType as any,
            title: payload.notificationTitle || payload.subject,
            message: payload.body.replace(/<[^>]*>/g, "").substring(0, 300),
            metadata: payload.metadata,
          });
        }

        channel.ack(msg);
        logger.info(`Email sent to ${payload.to}`);
      } catch (error: any) {
        logger.error("Failed to process email message:", error);
        // Update log if exists
        try {
          const content = JSON.parse(msg.content.toString());
          await EmailLog.findOneAndUpdate(
            { to: content.to, subject: content.subject, status: "queued" },
            { status: "failed", error: error.message, $inc: { attempts: 1 } }
          );
        } catch (_) { /* ignore log update failure */ }
        // Nack → re-queue once, then dead-letter
        channel.nack(msg, false, false);
      }
    });

    connection.on("error", (err: any) => logger.error("RabbitMQ error:", err));
    connection.on("close", () => {
      logger.warn("RabbitMQ closed, reconnecting in 5s...");
      setTimeout(connectRabbitMQ, 5000);
    });
  } catch (error) {
    logger.error("RabbitMQ connection failed:", error);
    setTimeout(connectRabbitMQ, 5000);
  }
};

export const publishToQueue = async (queue: string, message: object): Promise<boolean> => {
  if (!channel) {
    logger.error("RabbitMQ channel not available");
    return false;
  }
  try {
    await channel.assertQueue(queue, { durable: true });
    channel.sendToQueue(queue, Buffer.from(JSON.stringify(message)), { persistent: true });
    return true;
  } catch (error) {
    logger.error("Failed to publish message:", error);
    return false;
  }
};

export const closeRabbitMQ = async (): Promise<void> => {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
    logger.info("RabbitMQ connection closed");
  } catch (error) {
    logger.error("Error closing RabbitMQ:", error);
  }
};

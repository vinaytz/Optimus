import { getChannel } from "../config/rabbitmq";
import { sendEmail } from "../services/email.service";

interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  type: "otp" | "welcome" | "general";
  otp?: string;
}

/**
 * Start consuming messages from email queue
 */
export const startEmailConsumer = async (): Promise<void> => {
  try {
    const channel = getChannel();
    const queue = "email_queue";

    // Ensure queue exists
    await channel.assertQueue(queue, {
      durable: true, // Queue survives broker restarts
    });

    console.log("👂 Waiting for messages in queue:", queue);
    console.log("Press CTRL+C to exit\n");

    // Consume messages
    channel.consume(
      queue,
      async (msg: any) => {
        if (msg) {
          try {
            const content = msg.content.toString();
            const emailData: EmailMessage = JSON.parse(content);

            console.log("\n📨 Received email request:");
            console.log("  To:", emailData.to);
            console.log("  Subject:", emailData.subject);
            console.log("  Type:", emailData.type);

            // Send email using Resend
            const success = await sendEmail(emailData);

            if (success) {
              // Acknowledge message (remove from queue)
              channel.ack(msg);
              console.log("✅ Message processed and acknowledged\n");
            } else {
              // Reject and requeue if email failed
              console.log("❌ Email failed. Rejecting message...");
              channel.nack(msg, false, true); // Requeue the message
            }
          } catch (error) {
            console.error("❌ Error processing message:", error);
            // Reject message without requeue on parse errors
            channel.nack(msg, false, false);
          }
        }
      },
      {
        noAck: false, // Manual acknowledgment
      }
    );

    console.log("✅ Email consumer started successfully");
  } catch (error) {
    console.error("❌ Error starting email consumer:", error);
    throw error;
  }
};

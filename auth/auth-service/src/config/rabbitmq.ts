import amqplib from "amqplib";

let connection: any = null;
let channel: any = null;

export const connectRabbitMQ = async (): Promise<void> => {
  try {
    const rabbitmqURL = process.env.RABBITMQ_URL || "amqp://localhost:5672";
    
    connection = await amqplib.connect(rabbitmqURL);
    channel = await connection.createChannel();

    // Declare the queue for email service
    await channel.assertQueue("email_queue", {
      durable: true, // Queue will survive broker restarts
    });

    console.log("RabbitMQ connected successfully");
  } catch (error) {
    console.error("RabbitMQ connection error:", error);
    // Retry connection after 5 seconds
    setTimeout(connectRabbitMQ, 5000);
  }
};

export const getChannel = (): any => {
  if (!channel) {
    throw new Error("RabbitMQ channel is not initialized");
  }
  return channel;
};

export const closeRabbitMQ = async (): Promise<void> => {
  try {
    if (channel) await channel.close();
    if (connection) await connection.close();
    console.log("RabbitMQ connection closed");
  } catch (error) {
    console.error("Error closing RabbitMQ connection:", error);
  }
};

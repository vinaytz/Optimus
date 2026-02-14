import { getChannel } from "../config/rabbitmq";

interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  type: "otp" | "welcome" | "teacher_invite" | "password_reset" | "general";
  otp?: string;
  metadata?: Record<string, string>;
}

/**
 * Send email message to RabbitMQ queue
 */
export const sendEmailToQueue = async (emailData: EmailMessage): Promise<void> => {
  try {
    const channel = getChannel();
    const queue = "email_queue";

    const message = JSON.stringify(emailData);

    channel.sendToQueue(queue, Buffer.from(message), {
      persistent: true,
    });

    console.log(`Email message sent to queue for: ${emailData.to}`);
  } catch (error) {
    console.error("Error sending message to queue:", error);
    throw error;
  }
};

/**
 * Send OTP email via queue
 */
export const sendOTPEmail = async (email: string, otp: string): Promise<void> => {
  const emailData: EmailMessage = {
    to: email,
    subject: "Your OTP for Login",
    body: `Your OTP is: ${otp}. It will expire in 5 minutes.`,
    type: "otp",
    otp,
  };

  await sendEmailToQueue(emailData);
};

/**
 * Send welcome email via queue
 */
export const sendWelcomeEmail = async (email: string, name: string): Promise<void> => {
  const emailData: EmailMessage = {
    to: email,
    subject: "Welcome to Remote Classroom",
    body: `Hello ${name}, welcome to Remote Classroom! We're glad to have you.`,
    type: "welcome",
  };

  await sendEmailToQueue(emailData);
};

/**
 * Send teacher invitation email with temporary credentials
 */
export const sendTeacherInviteEmail = async (
  email: string,
  name: string,
  tempPassword: string
): Promise<void> => {
  const body = tempPassword
    ? `Hello ${name},\n\nYou have been invited as a teacher on Remote Classroom.\n\nYour login credentials:\nEmail: ${email}\nTemporary Password: ${tempPassword}\n\nPlease log in and change your password immediately.\n\nLogin at: ${process.env.FRONTEND_URL || "http://localhost:3000"}/teacher-login`
    : `Hello ${name},\n\nYou have been added to a new organization on Remote Classroom.\n\nLog in with your existing credentials to access it.`;

  const emailData: EmailMessage = {
    to: email,
    subject: "You're Invited as a Teacher — Remote Classroom",
    body,
    type: "teacher_invite",
    metadata: { tempPassword: tempPassword ? "true" : "false" },
  };

  await sendEmailToQueue(emailData);
};

/**
 * Send password reset email
 */
export const sendPasswordResetEmail = async (
  email: string,
  name: string,
  resetToken: string
): Promise<void> => {
  const resetUrl = `${process.env.FRONTEND_URL || "http://localhost:3000"}/reset-password?token=${resetToken}`;

  const emailData: EmailMessage = {
    to: email,
    subject: "Reset Your Password — Remote Classroom",
    body: `Hello ${name},\n\nYou requested a password reset.\n\nClick here to reset your password: ${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, please ignore this email.`,
    type: "password_reset",
    metadata: { resetUrl },
  };

  await sendEmailToQueue(emailData);
};

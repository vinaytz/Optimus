import nodemailer, { Transporter } from "nodemailer";
import { config } from "../config";
import logger from "../config/logger";

let transporter: Transporter;

const getTransporter = (): Transporter => {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp.host,
      port: config.smtp.port,
      secure: config.smtp.port === 465,
      auth: {
        user: config.smtp.user,
        pass: config.smtp.pass,
      },
    });
  }
  return transporter;
};

export const sendEmail = async (
  to: string,
  subject: string,
  html: string
): Promise<void> => {
  try {
    const info = await getTransporter().sendMail({
      from: config.smtp.from,
      to,
      subject,
      html,
    });
    logger.info(`Email sent: ${info.messageId} to ${to}`);
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    throw error;
  }
};

// ──── Templates ────
export const buildOtpEmail = (otp: string): string => `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px">
    <h2>Your OTP Code</h2>
    <p>Use the following code to verify your identity:</p>
    <div style="font-size:32px;font-weight:bold;letter-spacing:6px;text-align:center;padding:16px;background:#f5f5f5;border-radius:8px">${otp}</div>
    <p style="color:#666">This code expires in 5 minutes.</p>
  </div>
`;

export const buildWelcomeEmail = (name: string): string => `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px">
    <h2>Welcome to Remote Classroom!</h2>
    <p>Hi ${name},</p>
    <p>Your account has been successfully created. Start exploring classes and collaborate in real-time.</p>
    <a href="${config.frontendUrl}/dashboard" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px">Go to Dashboard</a>
  </div>
`;

export const buildTeacherInviteEmail = (orgName: string, tempPassword: string): string => `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px">
    <h2>You've Been Invited!</h2>
    <p>You have been invited to join <strong>${orgName}</strong> as a teacher on Remote Classroom.</p>
    <p>Your temporary password is: <strong>${tempPassword}</strong></p>
    <p>Please log in and change your password immediately.</p>
    <a href="${config.frontendUrl}/login" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px">Log In</a>
  </div>
`;

export const buildPaymentSuccessEmail = (amount: string, planName: string): string => `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px">
    <h2>Payment Successful</h2>
    <p>Your payment of <strong>${amount}</strong> for the <strong>${planName}</strong> plan has been received.</p>
    <p>Thank you for your subscription!</p>
    <a href="${config.frontendUrl}/dashboard" style="display:inline-block;padding:12px 24px;background:#22c55e;color:#fff;text-decoration:none;border-radius:6px">Go to Dashboard</a>
  </div>
`;

export const buildSessionReminderEmail = (className: string, startTime: string): string => `
  <div style="font-family:sans-serif;max-width:500px;margin:0 auto;padding:24px">
    <h2>Class Starting Soon</h2>
    <p>Your class <strong>${className}</strong> is starting at <strong>${startTime}</strong>.</p>
    <a href="${config.frontendUrl}/classes" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;text-decoration:none;border-radius:6px">Join Now</a>
  </div>
`;

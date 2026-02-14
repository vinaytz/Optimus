import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

interface EmailData {
  to: string;
  subject: string;
  body: string;
  type: "otp" | "welcome" | "general";
  otp?: string;
}

/**
 * Send email using Resend
 */
export const sendEmail = async (emailData: EmailData): Promise<boolean> => {
  try {
    const fromEmail = process.env.FROM_EMAIL || "onboarding@resend.dev";

    // Create HTML email based on type
    const htmlContent = generateEmailHTML(emailData);

    const result = await resend.emails.send({
      from: fromEmail,
      to: emailData.to,
      subject: emailData.subject,
      html: htmlContent,
    });

    console.log("✅ Email sent successfully:", {
      to: emailData.to,
      subject: emailData.subject,
      messageId: result.data?.id,
    });

    return true;
  } catch (error: any) {
    console.error("❌ Failed to send email:", error);
    console.error("Error details:", error.message);
    return false;
  }
};

/**
 * Generate HTML email content based on type
 */
function generateEmailHTML(emailData: EmailData): string {
  const { type, body, otp } = emailData;

  if (type === "otp") {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .container {
      background: #f9f9f9;
      border-radius: 10px;
      padding: 30px;
      margin: 20px 0;
    }
    .otp-box {
      background: #4F46E5;
      color: white;
      font-size: 32px;
      font-weight: bold;
      padding: 20px;
      text-align: center;
      border-radius: 8px;
      letter-spacing: 8px;
      margin: 20px 0;
    }
    .warning {
      background: #FEF3C7;
      border-left: 4px solid #F59E0B;
      padding: 12px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      color: #666;
      font-size: 12px;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>🔐 Your One-Time Password</h2>
    <p>You requested to login to your account. Use the OTP below to complete your login:</p>
    
    <div class="otp-box">${otp}</div>
    
    <div class="warning">
      <strong>⚠️ Important:</strong> This OTP will expire in 5 minutes. Do not share this code with anyone.
    </div>
    
    <p>If you didn't request this OTP, please ignore this email and ensure your account is secure.</p>
  </div>
  
  <div class="footer">
    <p>This is an automated message, please do not reply.</p>
  </div>
</body>
</html>
    `;
  }

  if (type === "welcome") {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .container {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 10px;
      padding: 40px;
      margin: 20px 0;
      text-align: center;
    }
    .content {
      background: white;
      color: #333;
      padding: 30px;
      border-radius: 8px;
      margin-top: 20px;
    }
    .footer {
      text-align: center;
      color: #666;
      font-size: 12px;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <h1>🎉 Welcome!</h1>
    <div class="content">
      <p>${body}</p>
      <p>We're excited to have you on board. Start exploring and make the most of your account!</p>
    </div>
  </div>
  
  <div class="footer">
    <p>This is an automated message, please do not reply.</p>
  </div>
</body>
</html>
    `;
  }

  // General email
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .container {
      background: #f9f9f9;
      border-radius: 10px;
      padding: 30px;
      margin: 20px 0;
    }
    .footer {
      text-align: center;
      color: #666;
      font-size: 12px;
      margin-top: 30px;
    }
  </style>
</head>
<body>
  <div class="container">
    <p>${body}</p>
  </div>
  
  <div class="footer">
    <p>This is an automated message, please do not reply.</p>
  </div>
</body>
</html>
  `;
}

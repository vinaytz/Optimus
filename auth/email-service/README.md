# 📬 Email Service

Email microservice that consumes RabbitMQ queue and sends transactional emails using Resend API.

## 🎯 Purpose

This service is responsible for:
- Consuming email messages from RabbitMQ `email_queue`
- Sending emails via Resend API
- Handling OTP emails, welcome emails, and general notifications
- Providing beautiful HTML email templates

## 🏗️ Architecture

```
Auth Service → RabbitMQ Queue → Email Service → Resend API → 📧 User Email
```

## 📦 Installation

```powershell
npm install
```

## ⚙️ Configuration

Create a `.env` file with:

```env
# RabbitMQ Configuration (CloudAMQP)
RABBITMQ_URL=amqps://your_cloudamqp_url_here

# Resend API Configuration
RESEND_API_KEY=re_your_api_key_here
FROM_EMAIL=onboarding@resend.dev

# Service Configuration
SERVICE_NAME=email-service
```

### Get Resend API Key:

1. Sign up at https://resend.com/
2. Go to **API Keys** section
3. Create new API key
4. Copy and paste into `.env`

### Email Address Options:

- **Testing:** `onboarding@resend.dev` (Resend's sandbox email)
  - Emails only sent to your Resend account email
  - No domain verification needed
  
- **Production:** `noreply@yourdomain.com`
  - Requires domain verification in Resend
  - Can send to any email address

## 🚀 Running the Service

### Development Mode:
```powershell
npm run dev
```

### Production Mode:
```powershell
npm run build
npm start
```

## 📨 Email Types

### 1. OTP Email
Sent during login for two-factor authentication.

**Template Features:**
- 6-digit OTP code in purple box
- 5-minute expiration notice
- Security warning
- Professional styling

**Sample:**
```
🔐 Your One-Time Password

Your OTP is: 123456

This code will expire in 5 minutes.
```

### 2. Welcome Email
Sent after successful user registration.

**Template Features:**
- Gradient header
- Personalized greeting
- Call-to-action
- Modern design

**Sample:**
```
Welcome to Our Platform!

Hello Alice Johnson!

We're excited to have you on board.
```

### 3. General Email
For any custom email content.

## 🔧 Architecture Details

### Message Consumer (`src/consumers/email.consumer.ts`)

```typescript
- Queue: email_queue (durable)
- Prefetch: 1 message at a time
- Acknowledgment: Manual (after successful send)
- Error Handling: Nack with requeue on failure
```

### Email Service (`src/services/email.service.ts`)

```typescript
- Provider: Resend SDK
- Templates: HTML with inline CSS
- Response Type: Success/error with messageId
```

### Connection Config (`src/config/rabbitmq.ts`)

```typescript
- Protocol: AMQPS (TLS)
- Connection Pooling: Single persistent connection
- Reconnection: Automatic on failure
- Graceful Shutdown: Properly closes channel and connection
```

## 📊 Monitoring

### Console Output

**Successful Email:**
```
📨 Received email request:
  To: user@example.com
  Subject: Your OTP for Login
  Type: otp
✅ Email sent successfully
  Message ID: abc123...
✅ Message processed and acknowledged
```

**Failed Email:**
```
❌ Failed to send email
  Error: Invalid API key
⚠️ Message negatively acknowledged and requeued
```

### CloudAMQP Dashboard

Monitor queue depth and message rates:
1. Go to https://customer.cloudamqp.com/
2. Click **RabbitMQ Manager**
3. View **email_queue** statistics

### Resend Dashboard

View sent emails and delivery status:
1. Go to https://resend.com/emails
2. See all email logs
3. Click email for details (status, content, timestamp)

## 🧪 Testing

### Manual Test

Start the service and trigger emails from auth service:

```powershell
# Terminal 1: Start email service
npm run dev

# Terminal 2: Start auth service
cd ..\auth-service
npm run dev

# Terminal 3: Test with curl or Postman
curl -X POST http://localhost:5000/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"name\":\"Test\",\"email\":\"test@example.com\",\"password\":\"test123\",\"role\":\"student\"}"
```

### Verify Success

Check console for:
```
✅ Email sent successfully
```

Check your email inbox for the welcome email!

## 🐛 Troubleshooting

### Issue: "RESEND_API_KEY is not set"
**Solution:** 
```powershell
# Check .env file exists and has API key
cat .env
# Should see: RESEND_API_KEY=re_...
```

### Issue: "RabbitMQ connection failed"
**Solution:**
```powershell
# Verify RabbitMQ URL in .env
# Test connection with auth service first
cd ..\auth-service
npm run test:connections
```

### Issue: "Email not received"
**Solutions:**
1. Check spam/junk folder
2. If using `onboarding@resend.dev`, email goes to your Resend account email only
3. Check Resend dashboard for email status
4. Verify console shows "Email sent successfully"

### Issue: Messages not being consumed
**Solutions:**
1. Check service is running (`npm run dev`)
2. Restart service if started before auth service
3. Check CloudAMQP dashboard for queue depth
4. Verify queue name matches: `email_queue`

## 📁 Project Structure

```
email-service/
├── src/
│   ├── config/
│   │   └── rabbitmq.ts          # RabbitMQ connection
│   ├── consumers/
│   │   └── email.consumer.ts     # Queue consumer logic
│   ├── services/
│   │   └── email.service.ts      # Resend email sending
│   └── server.ts                # Entry point
├── .env                         # Environment variables
├── .gitignore                   # Git ignore rules
├── package.json                 # Dependencies
├── tsconfig.json                # TypeScript config
├── nodemon.json                 # Hot reload config
└── README.md                    # This file
```

## 🔐 Security Notes

1. **Never commit `.env` file** - Contains sensitive API keys
2. **Use environment variables** - Don't hardcode credentials
3. **Validate email addresses** - Prevent spam/abuse
4. **Rate limiting** - Consider implementing in production
5. **Domain verification** - Required for production emails

## 📚 Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| resend | ^4.0.1 | Email sending API |
| amqplib | ^0.10.5 | RabbitMQ client |
| dotenv | ^16.4.7 | Environment variables |
| typescript | ^5.7.3 | Type safety |
| nodemon | ^3.1.9 | Development hot reload |

## 🚀 Production Deployment

### Environment Variables
Set these in your production environment:
- `RABBITMQ_URL` - CloudAMQP production URL
- `RESEND_API_KEY` - Resend production API key
- `FROM_EMAIL` - Verified domain email

### Build for Production
```powershell
npm run build
npm start
```

### Container Deployment
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
CMD ["node", "dist/server.js"]
```

## 📞 Support

- **Auth Service:** See `../auth-service/README.md`
- **Testing Guide:** See `../POSTMAN_EMAIL_TESTING_GUIDE.md`
- **Cloud Setup:** See `../CLOUD_SETUP_GUIDE.md`
- **Resend Docs:** https://resend.com/docs

---

**Built with ❤️ using Node.js, TypeScript, and Resend**

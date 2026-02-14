# 📬 Complete Testing Guide: Auth Service + Email Service

## 🎯 Overview

This guide will help you test the complete authentication flow with actual email sending:
1. **Auth Service** - Handles registration, login, OTP generation
2. **Email Service** - Consumes RabbitMQ queue and sends emails via Resend

---

## Part 1: Setup Email Service

### Step 1: Get Your Resend API Key

1. Go to https://resend.com/
2. Sign up for free account
3. Go to **API Keys** section
4. Click **Create API Key**
5. Copy your API key (starts with `re_...`)

### Step 2: Configure Email Service

1. Open `email-service/.env`
2. Update with your Resend API key:

```env
# RabbitMQ Configuration (CloudAMQP) - same as auth-service
RABBITMQ_URL=amqps://your_cloudamqp_url_here

# Resend API Configuration
RESEND_API_KEY=re_your_api_key_here
FROM_EMAIL=onboarding@resend.dev

# Service Configuration
SERVICE_NAME=email-service
```

**Important Notes:**
- `FROM_EMAIL`:
  - For testing: Use `onboarding@resend.dev` (Resend's test email)
  - For production: Use your verified domain (e.g., `noreply@yourdomain.com`)
- If using test email, emails will only be sent to your Resend account email

### Step 3: Install Dependencies

```powershell
cd D:\hack\optimus\backend\services\email-service
npm install
```

---

## Part 2: Start Both Services

### Terminal 1: Start Auth Service

```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run dev
```

**Expected Output:**
```
MongoDB connected ✓
Redis connected successfully ✓
RabbitMQ connected successfully ✓
Auth service running on port 5000 ✓
```

### Terminal 2: Start Email Service

```powershell
cd D:\hack\optimus\backend\services\email-service
npm run dev
```

**Expected Output:**
```
========================================
🚀 Starting email-service...
========================================

🔌 Connecting to RabbitMQ...
✅ RabbitMQ connected successfully
📬 Starting email consumer...
👂 Waiting for messages in queue: email_queue
Press CTRL+C to exit

✅ Email consumer started successfully

========================================
✅ email-service is running!
========================================
```

---

## Part 3: Postman Setup & Testing

### Option A: Import Postman Collection (Recommended)

1. **Download Collection:**
   - File: `auth-service/postman-collection.json`

2. **Import into Postman:**
   - Open Postman
   - Click **Import** button
   - Select `postman-collection.json`
   - Collection will appear in left sidebar

3. **Create Environment:**
   - Click **Environments** (gear icon)
   - Click **+** to create new environment
   - Name: `Auth Service Local`
   - Add variables:
     ```
     baseUrl = http://localhost:5000
     accessToken = (leave empty)
     refreshToken = (leave empty)
     userId = (leave empty)
     ```
   - Click **Save**
   - Select this environment in top-right dropdown

### Option B: Manual Postman Setup

Create requests manually following the steps below.

---

## Part 4: Complete Test Flow

### Test 1: Health Check ✅

**Request:**
- **Method:** GET
- **URL:** `http://localhost:5000/auth/test`

**Expected Response:**
```
Auth service working
```

---

### Test 2: Register New User 👤

**Request:**
- **Method:** POST
- **URL:** `http://localhost:5000/auth/register`
- **Headers:**
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "name": "Alice Johnson",
    "email": "YOUR_EMAIL@example.com",
    "password": "SecurePass123!",
    "role": "student"
  }
  ```

**⚠️ Important:** Replace `YOUR_EMAIL@example.com` with:
- **Your actual email** if using `onboarding@resend.dev` (Resend sends test emails to your account email)
- **Any email** if you've set up a custom domain in Resend

**Expected Response:**
```json
{
  "message": "User registered successfully",
  "userId": "65f1234567890abcdef12345"
}
```

**What Happens:**
1. ✅ User saved to MongoDB
2. ✅ Welcome email message sent to RabbitMQ queue
3. ✅ Email service consumes message
4. ✅ Welcome email sent via Resend!

**Check Email Service Console:**
```
📨 Received email request:
  To: alice@example.com
  Subject: Welcome to Our Platform
  Type: welcome
✅ Email sent successfully
✅ Message processed and acknowledged
```

**Check Your Email:**
- 📧 You should receive a beautiful welcome email!

---

### Test 3: Login (Request OTP) 🔐

**Request:**
- **Method:** POST
- **URL:** `http://localhost:5000/auth/login`
- **Headers:**
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "email": "YOUR_EMAIL@example.com",
    "password": "SecurePass123!"
  }
  ```

**Expected Response:**
```json
{
  "message": "OTP sent to your email. Please verify to complete login.",
  "email": "alice@example.com"
}
```

**What Happens:**
1. ✅ Password verified
2. ✅ 6-digit OTP generated (e.g., `123456`)
3. ✅ OTP stored in Redis (5-min expiry)
4. ✅ OTP email sent to RabbitMQ queue
5. ✅ Email service sends OTP email

**Check Auth Service Console:**
```
Generated OTP for alice@example.com: 123456
OTP stored for alice@example.com with 300s expiry
```

**Check Email Service Console:**
```
📨 Received email request:
  To: alice@example.com
  Subject: Your OTP for Login
  Type: otp
✅ Email sent successfully
```

**Check Your Email:**
- 📧 You should receive a beautiful OTP email with the 6-digit code!
- Example: `🔐 Your One-Time Password: 123456`

**Save the OTP** - you'll need it for the next step!

---

### Test 4: Verify OTP (Get JWT Tokens) 🎟️

**Request:**
- **Method:** POST
- **URL:** `http://localhost:5000/auth/verify-otp`
- **Headers:**
  ```
  Content-Type: application/json
  ```
- **Body (JSON):**
  ```json
  {
    "email": "YOUR_EMAIL@example.com",
    "otp": "123456"
  }
  ```

**⚠️ Important:** Replace `123456` with the OTP from:
- Your email (if email service is running)
- OR server console logs

**Expected Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "65f1234567890abcdef12345",
    "name": "Alice Johnson",
    "email": "alice@example.com",
    "role": "student",
    "isVerified": true
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**What Happens:**
1. ✅ OTP verified from Redis
2. ✅ OTP deleted (one-time use)
3. ✅ User marked as verified
4. ✅ JWT tokens generated
5. ✅ Tokens returned to user

**Save the tokens** - you'll need them for protected routes!

---

### Test 5: Test Invalid OTP ❌

**Request:**
- **Method:** POST
- **URL:** `http://localhost:5000/auth/verify-otp`
- **Body:**
  ```json
  {
    "email": "YOUR_EMAIL@example.com",
    "otp": "999999"
  }
  ```

**Expected Response:**
```json
{
  "message": "Invalid or expired OTP"
}
```

---

### Test 6: Test OTP Expiration ⏰

1. **Login again** (Test 3) to get a new OTP
2. **Wait 5+ minutes**
3. **Try to verify** with the old OTP

**Expected Response:**
```json
{
  "message": "Invalid or expired OTP"
}
```

---

## Part 5: Monitoring & Verification

### Check RabbitMQ Queue (CloudAMQP)

1. Go to https://customer.cloudamqp.com/
2. Click on your instance
3. Click **RabbitMQ Manager**
4. Go to **Queues** tab
5. Click on `email_queue`

**What to observe:**
- **During registration/login:** Message count increases
- **After email service processes:** Message count decreases
- **Graphs:** Show message rates

### Check Upstash Redis

1. Go to https://console.upstash.com/
2. Click on your database
3. Go to **Data Browser**
4. Search for: `otp:*`

**What to observe:**
- After login: See `otp:alice@example.com` with TTL countdown
- After verification: Key deleted
- After 5 minutes: Key auto-expires

### Check Resend Dashboard

1. Go to https://resend.com/emails
2. See all sent emails
3. Click on any email to view:
   - Status (sent, delivered, etc.)
   - Recipient
   - Timestamp
   - Email content

---

## Part 6: Postman Tests & Automation

### Add Test Scripts

For **Test 2 (Register)**:
```javascript
if (pm.response.code === 201) {
    const response = pm.response.json();
    pm.environment.set('userId', response.userId);
    pm.test('User registered successfully', function() {
        pm.expect(response.message).to.include('registered');
    });
}
```

For **Test 4 (Verify OTP)**:
```javascript
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.environment.set('accessToken', response.tokens.accessToken);
    pm.environment.set('refreshToken', response.tokens.refreshToken);
    pm.test('Tokens received', function() {
        pm.expect(response.tokens.accessToken).to.exist;
    });
}
```

### Run Collection

1. Click on collection name
2. Click **Run** button
3. Select all requests
4. Click **Run Auth Service API**
5. View results

---

## Part 7: Troubleshooting

### Issue: "RESEND_API_KEY is not set"
**Solution:** Check `email-service/.env` has valid API key

### Issue: Email not received
**Solutions:**
1. Check spam folder
2. If using `onboarding@resend.dev`, email only goes to your Resend account email
3. Check Resend dashboard for delivery status
4. Verify email service console shows "Email sent successfully"

### Issue: "RabbitMQ channel is not initialized"
**Solution:** Start email service AFTER auth service, or restart email service

### Issue: Messages stuck in queue
**Solution:**
1. Check email service is running
2. Check RabbitMQ connection in email service
3. Check Resend API key is valid

### Issue: OTP not in email
**Solution:** Check auth service console for generated OTP

---

## 📊 Success Criteria Checklist

After completing all tests:

- ✅ Health check returns 200
- ✅ User registration works
- ✅ Welcome email received in inbox
- ✅ Login generates OTP
- ✅ OTP email received with code
- ✅ Valid OTP verification returns tokens
- ✅ Invalid OTP rejected
- ✅ Expired OTP rejected (after 5 min)
- ✅ CloudAMQP shows message flow
- ✅ Upstash shows OTP with TTL
- ✅ Resend dashboard shows sent emails

---

## 🎓 What You've Built

### Complete Production-Ready System:

```
User Registration
    ↓
Auth Service → MongoDB (save user)
    ↓
RabbitMQ Queue ← Welcome Email Message
    ↓
Email Service → Resend → 📧 Welcome Email

User Login
    ↓
Auth Service → Validate Password
    ↓
Generate OTP → Redis (5-min TTL)
    ↓
RabbitMQ Queue ← OTP Email Message
    ↓
Email Service → Resend → 📧 OTP Email

User Enters OTP
    ↓
Auth Service → Verify from Redis
    ↓
Delete OTP → Generate JWT Tokens
    ↓
Return Access & Refresh Tokens
```

### Technology Stack:
- ✅ **Auth Service** - Node.js, Express, TypeScript
- ✅ **Email Service** - Node.js, TypeScript, Resend
- ✅ **MongoDB** - User storage
- ✅ **Upstash Redis** - OTP temporary storage
- ✅ **CloudAMQP** - Message queue
- ✅ **Resend** - Transactional emails
- ✅ **JWT** - Authentication tokens

---

## 🚀 Next Steps

1. **Add Protected Routes** - Use JWT middleware
2. **Refresh Token Endpoint** - Renew access tokens
3. **Password Reset Flow** - Similar OTP flow
4. **Rate Limiting** - Prevent spam
5. **Email Templates** - More email types
6. **Production Deploy** - All services are cloud-ready!

---

## 📚 Files Reference

| File | Purpose |
|------|---------|
| `postman-collection.json` | Import into Postman |
| `auth-service/.env` | Auth service config |
| `email-service/.env` | Email service config |
| `QUICK_START.md` | Quick setup guide |
| `CLOUD_SETUP_GUIDE.md` | Upstash/CloudAMQP setup |

---

**Congratulations!** 🎉 You now have a complete, production-ready authentication system with actual email sending!

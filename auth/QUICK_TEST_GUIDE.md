# 🧪 Quick Testing Guide - Register & Login Flow

## 🚀 Step 1: Start Services

### Terminal 1: Start Auth Service
```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run dev
```

**Wait for:**
```
✅ MongoDB connected
✅ Redis connected successfully
✅ RabbitMQ connected successfully
✅ Auth service running on port 5000
```

### Terminal 2: Start Email Service (Optional - for actual emails)
```powershell
cd D:\hack\optimus\backend\services\email-service
npm run dev
```

**Wait for:**
```
✅ RabbitMQ connected successfully
👂 Waiting for messages in queue: email_queue
✅ Email consumer started successfully
```

---

## 🧪 Step 2: Test Registration Flow

### Method A: Using PowerShell (curl)

```powershell
# Test 1: Register a new user
curl -X POST http://localhost:5000/auth/register `
  -H "Content-Type: application/json" `
  -d '{\"name\":\"Alice Johnson\",\"email\":\"alice@example.com\",\"password\":\"SecurePass123!\",\"role\":\"student\"}'
```

**Expected Response:**
```json
{
  "message": "User registered successfully",
  "userId": "65f1234567890abcdef12345"
}
```

**What Happens Behind the Scenes:**
1. ✅ Password hashed with bcrypt
2. ✅ User saved to MongoDB
3. ✅ Welcome email queued to RabbitMQ
4. ✅ Email service sends welcome email (if running)

**Check Auth Service Console:**
```
Email message sent to queue for: alice@example.com
```

**Check Email Service Console (if running):**
```
📨 Received email request:
  To: alice@example.com
  Subject: Welcome to Our Platform
✅ Email sent successfully
```

### Method B: Using Postman

1. **Import Collection:**
   - File: `auth-service/postman-collection.json`
   - Click **Import** in Postman

2. **Run Request:**
   - Select **"Register User"**
   - Change email to your email
   - Click **Send**

---

## 🔐 Step 3: Test Login Flow

### Method A: Using PowerShell

```powershell
# Test 2: Login with registered user
curl -X POST http://localhost:5000/auth/login `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"alice@example.com\",\"password\":\"SecurePass123!\"}'
```

**Expected Response:**
```json
{
  "message": "OTP sent to your email. Please verify to complete login.",
  "email": "alice@example.com"
}
```

**What Happens Behind the Scenes:**
1. ✅ Password verified against hash
2. ✅ 6-digit OTP generated (e.g., `123456`)
3. ✅ OTP stored in Redis with 5-minute TTL
4. ✅ OTP email queued to RabbitMQ
5. ✅ Email service sends OTP email (if running)

**Check Auth Service Console - IMPORTANT!**
```
Generated OTP for alice@example.com: 123456  ← COPY THIS!
OTP stored for alice@example.com with 300s expiry
```

**🔑 Save the OTP code from the console!**

### Method B: Using Postman

1. Select **"Login User"**
2. Update email/password
3. Click **Send**
4. **Check auth service console for OTP!**

---

## ✅ Step 4: Verify OTP

### Method A: Using PowerShell

```powershell
# Test 3: Verify OTP (use OTP from console above)
curl -X POST http://localhost:5000/auth/verify-otp `
  -H "Content-Type: application/json" `
  -d '{\"email\":\"alice@example.com\",\"otp\":\"123456\"}'
```

**Replace `123456` with the actual OTP from auth service console!**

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
5. ✅ Access token (7 days) + Refresh token (30 days) returned

**🎟️ Save the tokens for protected routes!**

### Method B: Using Postman

1. Select **"Verify OTP"**
2. Update email and OTP (from console)
3. Click **Send**
4. Tokens automatically saved to environment!

---

## 🎯 Complete Flow Visualization

```
📝 REGISTRATION FLOW
─────────────────────────────────────────────
User → POST /auth/register
  ├─→ Validate input
  ├─→ Hash password (bcrypt)
  ├─→ Save to MongoDB
  ├─→ Queue welcome email → RabbitMQ
  └─→ Response: { userId }

Email Service (if running):
  ├─→ Consume RabbitMQ message
  ├─→ Send welcome email via Resend
  └─→ Email delivered to user's inbox


🔐 LOGIN FLOW
─────────────────────────────────────────────
User → POST /auth/login
  ├─→ Find user in MongoDB
  ├─→ Verify password (bcrypt compare)
  ├─→ Generate 6-digit OTP
  ├─→ Store in Redis (5-min TTL)
  ├─→ Queue OTP email → RabbitMQ
  └─→ Response: { message: "OTP sent" }

Email Service (if running):
  ├─→ Consume RabbitMQ message
  ├─→ Send OTP email via Resend
  └─→ Email delivered with OTP code


✅ OTP VERIFICATION FLOW
─────────────────────────────────────────────
User → POST /auth/verify-otp (with OTP)
  ├─→ Verify OTP from Redis
  ├─→ Delete OTP (one-time use)
  ├─→ Mark user as verified
  ├─→ Generate Access Token (7 days)
  ├─→ Generate Refresh Token (30 days)
  └─→ Response: { user, tokens }
```

---

## 🧪 Testing Without Email Service

**You can test the complete auth flow WITHOUT starting the email service!**

Just:
1. Start **only auth service**
2. Test registration (user saved to DB)
3. Test login (check console for OTP)
4. Test OTP verification (paste OTP from console)

**Messages will queue in RabbitMQ and wait for the email service.**

---

## 📊 Monitoring Tools

### 1. Check MongoDB (User Data)
```
MongoDB Compass → Connect to your MongoDB URL
Database: chatDB
Collection: users
```

### 2. Check Redis (OTP Storage)
```powershell
# Redis Commander (if installed)
npm run redis-ui
# OR visit Upstash Console
```

**Look for keys:** `otp:alice@example.com`

### 3. Check RabbitMQ (Message Queue)
```
CloudAMQP Dashboard → RabbitMQ Manager → Queues → email_queue
```

**See queued/processed messages**

### 4. Check Resend (Email Logs)
```
https://resend.com/emails
```

**See all sent emails**

---

## ⚡ Quick Test All 3 Steps (Copy-Paste)

```powershell
# 1. Register
curl -X POST http://localhost:5000/auth/register -H "Content-Type: application/json" -d '{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"Test123!\",\"role\":\"student\"}'

# 2. Login (check console for OTP!)
curl -X POST http://localhost:5000/auth/login -H "Content-Type: application/json" -d '{\"email\":\"test@example.com\",\"password\":\"Test123!\"}'

# 3. Verify OTP (replace 123456 with actual OTP from console)
curl -X POST http://localhost:5000/auth/verify-otp -H "Content-Type: application/json" -d '{\"email\":\"test@example.com\",\"otp\":\"123456\"}'
```

---

## ❌ Common Issues

### Issue: "Email already exists"
**Solution:** Use a different email or delete user from MongoDB

### Issue: "Invalid or expired OTP"
**Solutions:**
- Check you copied OTP correctly from console
- OTP expires after 5 minutes - request new one
- Make sure Redis is connected

### Issue: "Invalid email or password"
**Solutions:**
- Check email is exactly the same as registration
- Check password is correct (case-sensitive)
- Verify user exists in MongoDB

### Issue: Can't connect to MongoDB/Redis/RabbitMQ
**Solution:** 
```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run test:connections
```

---

## 🎯 Success Checklist

After testing, you should see:

- ✅ User in MongoDB `chatDB.users` collection
- ✅ OTP in Redis (visible in Upstash console during 5-min window)
- ✅ Messages processed in CloudAMQP (queue depth = 0 after consumption)
- ✅ Emails in Resend dashboard (if email service running)
- ✅ JWT tokens received after OTP verification
- ✅ User `isVerified` changed from `false` to `true` in MongoDB

---

## 📚 Next Steps

1. **Test with Postman** - Import collection for easier testing
2. **Start Email Service** - See actual emails being sent
3. **Test Protected Routes** - Use JWT tokens to access protected endpoints
4. **Test Token Refresh** - Implement refresh token endpoint

---

**Happy Testing! 🚀**

For detailed testing with email delivery, see: `POSTMAN_EMAIL_TESTING_GUIDE.md`

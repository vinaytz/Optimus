# 🚀 Quick Start Guide - Complete Setup in 10 Minutes

## Step-by-Step Setup

### ✅ Step 1: Setup Upstash Redis (2 minutes)

1. Go to https://console.upstash.com/
2. Sign up (free)
3. Click **"Create Database"**
   - Name: `auth-service-redis`
   - Type: Regional
   - Region: Choose closest to you
   - Click **Create**
4. Copy the **Redis URL** that looks like:
   ```
   redis://default:AbCdEf123@us1-endpoint.upstash.io:6379
   ```

---

### ✅ Step 2: Setup CloudAMQP (2 minutes)

1. Go to https://www.cloudamqp.com/
2. Sign up (free)
3. Click **"+ Create New Instance"**
   - Name: `auth-service-rabbitmq`
   - Plan: **Lemur (Free)**
   - Region: Choose closest to you
   - Click **Create**
4. Click on your instance name
5. Copy the **AMQP URL** that looks like:
   ```
   amqps://username:password@hawk.rmq.cloudamqp.com/instance
   ```

---

### ✅ Step 3: Configure .env (1 minute)

Open `.env` file and update:

```env
PORT=5000
MONGO_URL=mongodb+srv://ankits0057_db_user:OeUiRit8V8gR7xoz@cluster0.tmdoi0v.mongodb.net/?appName=Cluster0

# Upstash Redis - PASTE YOUR URL HERE
REDIS_URL=redis://default:YOUR_PASSWORD@YOUR_ENDPOINT.upstash.io:6379

# CloudAMQP RabbitMQ - PASTE YOUR URL HERE
RABBITMQ_URL=amqps://username:password@YOUR_INSTANCE.rmq.cloudamqp.com/instance

# JWT Configuration
JWT_SECRET=THISISTHESAFEST26SECRETKEYYO
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_REFRESH_EXPIRES_IN=30d

# OTP Configuration
OTP_EXPIRY_MINUTES=5
```

**Important:** 
- Replace `YOUR_PASSWORD` and `YOUR_ENDPOINT` with your Upstash credentials
- Replace `username:password@YOUR_INSTANCE` with your CloudAMQP credentials

---

### ✅ Step 4: Test Connections (1 minute)

```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run test:connections
```

**Expected Output:**
```
🧪 Testing Cloud Service Connections...

📡 Testing Redis (Upstash)...
   ✅ Redis connected! PONG: PONG
   ✅ Write test successful
   ✅ Read test successful. Value: Hello from Auth Service!
   ✅ TTL test successful. Expires in: 60 seconds
   ✅ Redis (Upstash) - ALL TESTS PASSED!

📡 Testing RabbitMQ (CloudAMQP)...
   ✅ RabbitMQ connected!
   ✅ Channel created
   ✅ Queue created: test_connection_queue
   ✅ Test message sent
   ✅ Test message received: Hello from Auth Service!
   ✅ Test queue deleted
   ✅ RabbitMQ (CloudAMQP) - ALL TESTS PASSED!

🎉 All connections successful!
```

❌ **If tests fail:** Check your .env credentials are correct

---

### ✅ Step 5: Start the Service (1 minute)

```powershell
npm run dev
```

**Expected Output:**
```
MongoDB connected ✓
Redis connected successfully ✓
RabbitMQ connected successfully ✓
Auth service running on port 5000 ✓
```

---

### ✅ Step 6: Test the API (3 minutes)

#### 6.1 Register a User
```powershell
$body = @{
    name = "Alice Johnson"
    email = "alice@test.com"
    password = "test123"
    role = "student"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/register" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

**Expected:** `User registered successfully`

#### 6.2 Login (Get OTP)
```powershell
$body = @{
    email = "alice@test.com"
    password = "test123"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/login" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

**Expected:** `OTP sent to your email`

**⚠️ IMPORTANT:** Check your server console - you'll see:
```
Generated OTP for alice@test.com: 123456
```

Copy this OTP!

#### 6.3 Verify OTP (Get Tokens)
```powershell
$body = @{
    email = "alice@test.com"
    otp = "123456"  # Use OTP from console
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/verify-otp" `
    -Method Post `
    -Body $body `
    -ContentType "application/json" | ConvertTo-Json -Depth 5
```

**Expected:** JWT tokens + user data! 🎉

---

## 📊 View Live Data (Visualization)

### Option 1: Upstash Console (Recommended)
1. Go to https://console.upstash.com/
2. Click on your database
3. Go to **"Data Browser"** tab
4. Search for: `otp:*`
5. You'll see OTP keys with TTL countdown!

### Option 2: CloudAMQP Manager (Built-in)
1. Go to https://customer.cloudamqp.com/
2. Click on your instance
3. Click **"RabbitMQ Manager"**
4. Go to **"Queues"** tab
5. Click on `email_queue`
6. Click **"Get messages"** to see email JSON

### Option 3: Redis Commander (Local GUI)

**Terminal 2:**
```powershell
npm run redis-ui
```

**Browser:** http://localhost:8081
- Click "+" to add Upstash connection
- Browse all keys live!

---

## 🎯 Quick Test Checklist

After completing steps 1-6:

- ✅ User registration works
- ✅ Welcome email in CloudAMQP queue
- ✅ Login generates OTP (visible in console)
- ✅ OTP stored in Upstash (visible in Data Browser)
- ✅ OTP email in CloudAMQP queue
- ✅ Valid OTP returns JWT tokens
- ✅ User marked as verified

---

## 📁 Complete File Structure

```
auth-service/
├── src/
│   ├── config/
│   │   ├── db.ts              ← MongoDB connection
│   │   ├── redis.ts           ← Upstash Redis connection
│   │   └── rabbitmq.ts        ← CloudAMQP connection
│   ├── models/
│   │   └── user.model.ts      ← User schema
│   ├── services/
│   │   ├── otp.service.ts     ← OTP generation/verification
│   │   ├── email-producer.service.ts  ← Queue producer
│   │   └── token.service.ts   ← JWT tokens
│   ├── controllers/
│   │   └── auth.controller.ts ← Register/Login/Verify
│   ├── routes/
│   │   └── auth.route.ts      ← API routes
│   ├── app.ts                 ← Express app
│   └── server.ts              ← Server startup
├── .env                       ← Configuration
├── test-connections.js        ← Connection test
├── CLOUD_SETUP_GUIDE.md      ← Detailed setup
├── COMPLETE_TESTING_GUIDE.md ← Full testing guide
└── package.json
```

---

## 🎓 What You Built

### Complete OTP Authentication System:
```
Register → Save User → Queue Welcome Email
Login → Validate → Generate OTP → Store in Redis → Queue OTP Email
Verify OTP → Check Redis → Delete OTP → Return JWT Tokens
```

### Technology Stack:
- ✅ **Node.js + Express + TypeScript**
- ✅ **MongoDB** - User storage
- ✅ **Upstash Redis** - OTP temporary storage (5 min TTL)
- ✅ **CloudAMQP** - Email message queue
- ✅ **JWT** - Access & refresh tokens
- ✅ **bcrypt** - Password hashing

---

## 📚 Documentation Index

| Guide | Purpose |
|-------|---------|
| **QUICK_START.md** (this file) | Fast setup & testing |
| **CLOUD_SETUP_GUIDE.md** | Detailed Upstash/CloudAMQP setup |
| **COMPLETE_TESTING_GUIDE.md** | Comprehensive API testing |
| **README.md** | Architecture & API reference |
| **TESTING.md** | Original testing guide |

---

## 🆘 Troubleshooting

### Issue: Connection test fails for Redis
**Solution:**
1. Check `.env` - REDIS_URL must be exact copy from Upstash
2. URL should start with `redis://` (not `rediss://`)
3. No spaces before/after URL

### Issue: Connection test fails for RabbitMQ
**Solution:**
1. Check `.env` - RABBITMQ_URL must start with `amqps://` (with 's')
2. Copy URL directly from CloudAMQP instance page
3. Ensure instance is in "Running" status

### Issue: OTP not visible in Upstash Console
**Solution:**
1. Login was successful? Check server console
2. Click "Refresh" in Upstash Data Browser
3. Search pattern: `otp:*`
4. OTP expires in 5 minutes - might be deleted

### Issue: No messages in CloudAMQP queue
**Solution:**
1. Check RabbitMQ Manager → Queues tab
2. Queue named `email_queue` should exist
3. Messages might be consumed already
4. Check "Message rates" graph for activity

---

## 🎉 Success!

You now have:
- ✅ Cloud-based Redis (Upstash) for OTP storage
- ✅ Cloud-based RabbitMQ (CloudAMQP) for email queue
- ✅ Complete OTP authentication flow
- ✅ Real-time visualization dashboards
- ✅ JWT token generation
- ✅ Production-ready architecture

---

## 🚀 Next Steps

1. **Build Email Consumer Service**
   - Consume `email_queue` from RabbitMQ
   - Use Nodemailer or AWS SES to send actual emails

2. **Add Authentication Middleware**
   - Protect routes with JWT verification
   - Role-based access control

3. **Add Refresh Token Endpoint**
   - POST /auth/refresh
   - Renew access tokens

4. **Add Rate Limiting**
   - Prevent OTP brute force
   - Max 3 attempts per email

5. **Deploy to Production**
   - Upstash & CloudAMQP already cloud-ready!
   - Deploy Node.js service to Heroku/AWS/Azure

---

**Need help?** Check the detailed guides:
- Setup issues → [CLOUD_SETUP_GUIDE.md](./CLOUD_SETUP_GUIDE.md)
- Testing help → [COMPLETE_TESTING_GUIDE.md](./COMPLETE_TESTING_GUIDE.md)
- API reference → [README.md](./README.md)

**Happy coding! 🎊**

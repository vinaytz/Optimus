# Auth Service - Complete Implementation

## 🎯 Architecture Overview

This auth service implements a secure OTP-based authentication flow using:
- **MongoDB**: User data storage
- **Redis**: Temporary OTP storage (5-minute TTL)
- **RabbitMQ**: Message queue for email service
- **JWT**: Access & refresh tokens

## 📋 Authentication Flow

### 1. **Registration Flow**
```
Client → POST /auth/register
  ↓
Save User to MongoDB (password hashed with bcrypt)
  ↓
Send Welcome Email to RabbitMQ Queue
  ↓
Return Success Response
```

### 2. **Login Flow**
```
Client → POST /auth/login (email + password)
  ↓
Validate User & Password
  ↓
Generate 6-digit OTP
  ↓
Store OTP in Redis (5 min TTL)
  ↓
Send OTP to RabbitMQ Queue → Email Service
  ↓
Return "OTP sent" response
```

### 3. **OTP Verification Flow**
```
Client → POST /auth/verify-otp (email + OTP)
  ↓
Verify OTP from Redis
  ↓
Delete OTP (one-time use)
  ↓
Generate JWT Access & Refresh Tokens
  ↓
Return tokens + user data
```

## 📁 Project Structure

```
src/
├── config/
│   ├── db.ts              # MongoDB connection
│   ├── redis.ts           # Redis connection
│   └── rabbitmq.ts        # RabbitMQ connection & channel
│
├── models/
│   └── user.model.ts      # User schema (name, email, password, role)
│
├── services/
│   ├── otp.service.ts          # Generate, store, verify OTP
│   ├── email-producer.service.ts # Send messages to RabbitMQ
│   └── token.service.ts        # JWT generation & verification
│
├── controllers/
│   └── auth.controller.ts # Register, Login, Verify-OTP handlers
│
├── routes/
│   └── auth.route.ts      # API routes
│
├── app.ts                 # Express app setup
└── server.ts             # Server initialization
```

## 🔌 API Endpoints

### 1. Register User
```http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "role": "student" // or "teacher"
}
```

**Response:**
```json
{
  "message": "User registered successfully",
  "userId": "65abc123..."
}
```

### 2. Login (Request OTP)
```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "message": "OTP sent to your email. Please verify to complete login.",
  "email": "john@example.com"
}
```

### 3. Verify OTP
```http
POST /auth/verify-otp
Content-Type: application/json

{
  "email": "john@example.com",
  "otp": "123456"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "65abc123...",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "student",
    "isVerified": true
  },
  "tokens": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

## 🚀 Setup & Installation

### Prerequisites
Make sure you have the following running:
- **MongoDB** (cloud or local)
- **Redis** (port 6379)
- **RabbitMQ** (port 5672)

### Install Redis (Windows)
```powershell
# Using Chocolatey
choco install redis-64

# Or download from: https://github.com/microsoftarchive/redis/releases
```

### Install RabbitMQ (Windows)
```powershell
# Using Chocolatey
choco install rabbitmq

# Or download from: https://www.rabbitmq.com/download.html
```

### Environment Variables
Update `.env` file:
```env
PORT=5000
MONGO_URL=your_mongodb_connection_string

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# RabbitMQ
RABBITMQ_URL=amqp://localhost:5672

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_REFRESH_EXPIRES_IN=30d

# OTP
OTP_EXPIRY_MINUTES=5
```

### Run the Service
```powershell
npm run dev
```

## 🧪 Testing the Flow

### Step 1: Register
```powershell
curl -X POST http://localhost:5000/auth/register `
  -H "Content-Type: application/json" `
  -d '{"name":"Test User","email":"test@example.com","password":"pass123","role":"student"}'
```

### Step 2: Login (Get OTP)
```powershell
curl -X POST http://localhost:5000/auth/login `
  -H "Content-Type: application/json" `
  -d '{"email":"test@example.com","password":"pass123"}'
```

**Check console logs** for the OTP (in development mode).

### Step 3: Verify OTP
```powershell
curl -X POST http://localhost:5000/auth/verify-otp `
  -H "Content-Type: application/json" `
  -d '{"email":"test@example.com","otp":"123456"}'
```

## 🔐 Security Features

1. **Password Hashing**: bcrypt with salt rounds = 10
2. **OTP Expiry**: 5 minutes TTL in Redis
3. **One-time OTP**: Deleted after verification
4. **JWT Tokens**: Both access & refresh tokens
5. **Role-based**: Teacher/Student roles

## 📊 Key Components Explained

### OTP Service (`otp.service.ts`)
- **generateOTP()**: Creates random 6-digit OTP
- **storeOTP()**: Saves to Redis with 5-min expiry
- **verifyOTP()**: Validates and deletes OTP

### Email Producer (`email-producer.service.ts`)
- Sends messages to RabbitMQ queue
- Email service (separate microservice) consumes queue
- Supports multiple email types (OTP, welcome, etc.)

### Token Service (`token.service.ts`)
- Generates JWT access tokens (7 days)
- Generates refresh tokens (30 days)
- Verify token methods for authentication

## 🎯 Next Steps

1. **Create Email Consumer Service**: 
   - Separate service that consumes RabbitMQ queue
   - Uses Nodemailer or AWS SES to send emails

2. **Add Middleware**:
   - JWT authentication middleware
   - Role-based authorization

3. **Add Refresh Token Endpoint**:
   - POST /auth/refresh - Get new access token

4. **Add Rate Limiting**:
   - Prevent OTP spam/brute force

## 📝 Notes

- OTP is logged to console in development (remove in production)
- Make sure Redis & RabbitMQ are running before starting
- Update JWT secrets in production environment
- The email queue expects an email service consumer

---

**Status**: ✅ Fully implemented and ready to test!

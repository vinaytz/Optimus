# 🧪 Complete Testing Guide - Auth Service with Visualization

## Prerequisites Checklist

Before testing, ensure:
- ✅ Upstash Redis configured (see CLOUD_SETUP_GUIDE.md)
- ✅ CloudAMQP RabbitMQ configured
- ✅ .env file updated with correct credentials
- ✅ Dependencies installed (`npm install`)

---

## Part 1: Start All Services

### 1.1 Terminal 1: Start Auth Service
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

❗ If any connection fails, check your .env credentials!

### 1.2 Terminal 2: Start Redis Commander (Optional - for local visualization)
```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run redis-ui
```

**Access:** http://localhost:8081

### 1.3 Browser Tabs: Open Visualization Dashboards
1. **Upstash Console**: https://console.upstash.com/ → Your Database → Data Browser
2. **CloudAMQP Manager**: https://customer.cloudamqp.com/ → Your Instance → RabbitMQ Manager

---

## Part 2: Test Flow with Real-Time Visualization

### Test Scenario: Complete User Journey
We'll register a user, login (get OTP), verify OTP, and watch everything happen in real-time!

---

### 🎬 Test 1: Register User

#### Step 1: Send Registration Request
```powershell
$body = @{
    name = "Alice Johnson"
    email = "alice@example.com"
    password = "securePass123"
    role = "student"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/auth/register" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"

$response | ConvertTo-Json
```

#### Expected Response:
```json
{
  "message": "User registered successfully",
  "userId": "65f1234567890abcdef12345"
}
```

#### 📊 What to Check:

**✓ Server Console:**
```
Email message sent to queue for: alice@example.com
```

**✓ CloudAMQP Manager → Queues Tab:**
- `email_queue` should show: **1 message**
- Click on queue → "Get messages" → See welcome email JSON:
```json
{
  "to": "alice@example.com",
  "subject": "Welcome to Our Platform",
  "body": "Hello Alice Johnson, welcome...",
  "type": "welcome"
}
```

**✓ MongoDB:**
- User created with `isVerified: false`

---

### 🎬 Test 2: Login (Request OTP)

#### Step 1: Send Login Request
```powershell
$body = @{
    email = "alice@example.com"
    password = "securePass123"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/auth/login" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"

$response | ConvertTo-Json
```

#### Expected Response:
```json
{
  "message": "OTP sent to your email. Please verify to complete login.",
  "email": "alice@example.com"
}
```

#### 📊 What to Check:

**✓ Server Console:**
```
Generated OTP for alice@example.com: 123456
OTP stored for alice@example.com with 300s expiry
Email message sent to queue for: alice@example.com
```

**IMPORTANT:** Copy the OTP from console (e.g., `123456`)

**✓ Upstash Console → Data Browser:**
1. Click "Refresh" or search for keys
2. You should see: `otp:alice@example.com`
3. Click on it to view:
   - **Value**: `123456` (the OTP)
   - **TTL**: `296` (seconds remaining, counting down)

**✓ Redis Commander (if running):**
- Click refresh icon
- See `otp:alice@example.com` in key list
- Click to view value and TTL

**✓ CloudAMQP Manager → Queues:**
- `email_queue` now has **2 messages** (welcome + OTP)
- Click "Get messages" → See OTP email:
```json
{
  "to": "alice@example.com",
  "subject": "Your OTP for Login",
  "body": "Your OTP is: 123456. It will expire in 5 minutes.",
  "type": "otp",
  "otp": "123456"
}
```

---

### 🎬 Test 3: Verify OTP (Get JWT Tokens)

#### Step 1: Send Verify OTP Request
```powershell
$body = @{
    email = "alice@example.com"
    otp = "123456"  # Use OTP from server console
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri "http://localhost:5000/auth/verify-otp" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"

$response | ConvertTo-Json -Depth 5
```

#### Expected Response:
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

#### 📊 What to Check:

**✓ Upstash Console → Data Browser:**
- Refresh and search for `otp:alice@example.com`
- **Key should be GONE!** (OTP deleted after verification)

**✓ Redis Commander:**
- Refresh → `otp:alice@example.com` no longer exists

**✓ Server Console:**
- No errors
- User marked as verified

#### Step 2: Save the Access Token
```powershell
$accessToken = $response.tokens.accessToken
Write-Host "Access Token saved: $accessToken"
```

---

### 🎬 Test 4: Test Invalid OTP (Error Handling)

#### Try Invalid OTP:
```powershell
$body = @{
    email = "alice@example.com"
    otp = "999999"  # Wrong OTP
} | ConvertTo-Json

try {
    Invoke-RestMethod -Uri "http://localhost:5000/auth/verify-otp" `
        -Method Post `
        -Body $body `
        -ContentType "application/json"
} catch {
    $_.Exception.Response.StatusCode
    $_ | ConvertFrom-Json
}
```

#### Expected Response:
```json
{
  "message": "Invalid or expired OTP"
}
```

---

### 🎬 Test 5: Test OTP Expiration (TTL)

#### Step 1: Login Again
```powershell
$body = @{
    email = "alice@example.com"
    password = "securePass123"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/login" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

#### Step 2: Watch TTL in Upstash Console
1. Go to Upstash Console → Data Browser
2. Find `otp:alice@example.com`
3. Watch TTL count down: `300 → 299 → 298...`
4. Key expires automatically after 5 minutes!

#### Step 3: Try Using Expired OTP
```powershell
# Wait 5 minutes, then try:
$body = @{
    email = "alice@example.com"
    otp = "123456"  # Even correct OTP won't work
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/verify-otp" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

**Expected:** `Invalid or expired OTP`

---

## Part 3: Using Access Token (Future Use)

When you build protected routes:

```powershell
# Example protected endpoint request
Invoke-RestMethod -Uri "http://localhost:5000/protected-route" `
    -Method Get `
    -Headers @{
        "Authorization" = "Bearer $accessToken"
    }
```

---

## Part 4: Postman/Thunder Client Testing

### Setup Postman Collection

**1. Register:**
- Method: `POST`
- URL: `http://localhost:5000/auth/register`
- Body (JSON):
```json
{
  "name": "Bob Smith",
  "email": "bob@example.com",
  "password": "test123",
  "role": "teacher"
}
```

**2. Login:**
- Method: `POST`
- URL: `http://localhost:5000/auth/login`
- Body (JSON):
```json
{
  "email": "bob@example.com",
  "password": "test123"
}
```
- **Action:** Check server console for OTP!

**3. Verify OTP:**
- Method: `POST`
- URL: `http://localhost:5000/auth/verify-otp`
- Body (JSON):
```json
{
  "email": "bob@example.com",
  "otp": "YOUR_OTP_FROM_CONSOLE"
}
```
- **Action:** Copy `accessToken` from response

---

## Part 5: Troubleshooting

### Issue: "Redis connection error"
**Check:**
```powershell
# Test Redis URL manually
redis-cli -u YOUR_REDIS_URL ping
```
Or use a quick test:
```javascript
const Redis = require('ioredis');
const redis = new Redis(process.env.REDIS_URL);
redis.ping().then(() => console.log('Connected!')).catch(console.error);
```

### Issue: "RabbitMQ connection error"
**Check:**
- RABBITMQ_URL starts with `amqps://` (not `amqp://`)
- Copy-paste credentials directly from CloudAMQP
- No extra spaces in .env

### Issue: "OTP not showing in Redis"
**Check:**
- Login was successful
- No errors in server console
- Refresh Upstash console
- Key pattern: `otp:email@example.com`

### Issue: "Messages not in RabbitMQ queue"
**Check:**
- Queue name: `email_queue` exists
- CloudAMQP Manager → Queues tab
- Check "Message rates" graph for activity

---

## Part 6: Monitoring Dashboard Checklist

### During Active Testing, Monitor:

| Dashboard | What to Watch | Expected Behavior |
|-----------|---------------|-------------------|
| **Server Console** | Logs & OTP codes | See OTP printed, connection confirmations |
| **Upstash Data Browser** | `otp:*` keys | Keys appear/disappear, TTL counts down |
| **CloudAMQP Queues** | `email_queue` count | Message count increases when emails sent |
| **CloudAMQP Manager** | Overview stats | Connection count = 1, no errors |
| **Redis Commander** | All keys live view | Real-time key updates |

---

## Part 7: Performance Testing

### Test Multiple Users:
```powershell
$users = @(
    @{ name="User1"; email="user1@test.com"; password="pass1"; role="student" },
    @{ name="User2"; email="user2@test.com"; password="pass2"; role="teacher" },
    @{ name="User3"; email="user3@test.com"; password="pass3"; role="student" }
)

foreach ($user in $users) {
    $body = $user | ConvertTo-Json
    Invoke-RestMethod -Uri "http://localhost:5000/auth/register" `
        -Method Post -Body $body -ContentType "application/json"
    Start-Sleep -Seconds 1
}
```

**Check Upstash Console:**
- Multiple `otp:*` keys after logins
- Monitor command count (free tier: 10,000/day)

**Check CloudAMQP:**
- Multiple messages in queue
- Message rate graph shows activity

---

## Part 8: Clean Up After Testing

### Clear Redis Keys:
**Upstash Console:**
1. Go to Data Browser
2. Click on each `otp:*` key
3. Click "Delete"

**Or via CLI:**
```powershell
redis-cli -u YOUR_REDIS_URL DEL otp:alice@example.com
```

### Purge RabbitMQ Queue:
**CloudAMQP Manager:**
1. Go to Queues tab
2. Click on `email_queue`
3. Click "Purge" button

---

## 🎯 Success Criteria Checklist

After completing all tests:

- ✅ User registration works
- ✅ Welcome email appears in RabbitMQ queue
- ✅ Login generates OTP
- ✅ OTP visible in Redis with TTL
- ✅ OTP email appears in RabbitMQ queue
- ✅ Valid OTP verification returns JWT tokens
- ✅ OTP deleted from Redis after verification
- ✅ Invalid OTP rejected
- ✅ Expired OTP rejected (after 5 min)
- ✅ All dashboards show expected data

---

## 📸 Screenshot Checklist for Documentation

1. Upstash Console showing `otp:*` key with TTL
2. CloudAMQP queue with messages
3. Redis Commander with OTP keys
4. Postman successful responses
5. Server console with OTP generation logs

---

**Congratulations!** 🎉 You've successfully tested the complete OTP authentication flow with full visualization!

**Next Steps:**
- Build Email Consumer Service to actually send emails
- Add authentication middleware for protected routes
- Implement refresh token endpoint

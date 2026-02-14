# Quick Testing Guide

## Prerequisites Check

Before running the service, ensure these are running:

```powershell
# Check Redis
redis-cli ping
# Should return: PONG

# Check RabbitMQ Management UI
# Open: http://localhost:15672
# Default credentials: guest/guest
```

## Start the Service

```powershell
cd D:\hack\optimus\backend\services\auth-service
npm run dev
```

You should see:
```
MongoDB connected
Redis connected successfully
RabbitMQ connected successfully
Auth service running on port 5000
```

## Test API Calls (Using PowerShell)

### 1. Test Health Check
```powershell
curl http://localhost:5000/auth/test
```

### 2. Register a New User
```powershell
$body = @{
    name = "Alice Smith"
    email = "alice@test.com"
    password = "test123"
    role = "student"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/register" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

### 3. Login (Request OTP)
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

**⚠️ Check the console logs** - you'll see the OTP printed there (for development).

Example output:
```
Generated OTP for alice@test.com: 123456
OTP stored for alice@test.com with 300s expiry
```

### 4. Verify OTP (Complete Login)
```powershell
$body = @{
    email = "alice@test.com"
    otp = "123456"  # Use the OTP from console
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:5000/auth/verify-otp" `
    -Method Post `
    -Body $body `
    -ContentType "application/json"
```

You should receive JWT tokens!

## Check RabbitMQ Queue

1. Open RabbitMQ Management: http://localhost:15672
2. Go to **Queues** tab
3. You should see `email_queue` with messages

## Check Redis OTP Storage

```powershell
# Connect to Redis CLI
redis-cli

# Check stored OTP
GET otp:alice@test.com

# Check TTL (time remaining)
TTL otp:alice@test.com

# Exit Redis CLI
exit
```

## Common Issues

### Issue: MongoDB Connection Error
**Solution**: Check your MONGO_URL in `.env`

### Issue: Redis Connection Refused
**Solution**: 
```powershell
# Start Redis server
redis-server
```

### Issue: RabbitMQ Connection Error
**Solution**:
```powershell
# Start RabbitMQ
rabbitmq-server
# Or on Windows Service
net start RabbitMQ
```

### Issue: OTP Expired
**Solution**: The OTP expires in 5 minutes. Request a new OTP by calling login again.

---

## Using Postman or Thunder Client

If you prefer using Postman/Thunder Client:

### Register
- **Method**: POST
- **URL**: http://localhost:5000/auth/register
- **Body** (JSON):
```json
{
  "name": "Bob Johnson",
  "email": "bob@test.com",
  "password": "secure123",
  "role": "teacher"
}
```

### Login
- **Method**: POST
- **URL**: http://localhost:5000/auth/login
- **Body** (JSON):
```json
{
  "email": "bob@test.com",
  "password": "secure123"
}
```

### Verify OTP
- **Method**: POST
- **URL**: http://localhost:5000/auth/verify-otp
- **Body** (JSON):
```json
{
  "email": "bob@test.com",
  "otp": "YOUR_OTP_HERE"
}
```

---

**Happy Testing! 🚀**

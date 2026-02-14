# 🚀 Cloud Setup Guide: Upstash Redis + CloudAMQP

## Step 1: Setup Upstash Redis (Free Tier)

### 1.1 Create Upstash Account
1. Go to: https://console.upstash.com/
2. Sign up with GitHub/Google (free)
3. Verify your email

### 1.2 Create Redis Database
1. Click **"Create Database"**
2. Choose:
   - **Name**: `auth-service-redis` (or any name)
   - **Type**: Regional (free)
   - **Region**: Choose closest to you
   - **TLS**: Enabled ✓
3. Click **"Create"**

### 1.3 Get Connection Details
After creating, you'll see the dashboard. Copy the following:

**Option A: Use Connection String (Recommended)**
```
Find: "REST URL" or "Redis URL"
Copy the URL that looks like:
redis://default:AbCdEf123456@us1-happy-bee-12345.upstash.io:6379
```

**Option B: Use Individual Parameters**
```
Endpoint: us1-happy-bee-12345.upstash.io
Port: 6379
Password: AbCdEf123456xxxxxxxxxxx
```

### 1.4 Update .env File

**Using Connection String (Easier):**
```env
REDIS_URL=redis://default:YOUR_PASSWORD@YOUR_ENDPOINT.upstash.io:6379
```

**OR Using Individual Values:**
```env
REDIS_HOST=your-endpoint.upstash.io
REDIS_PORT=6379
REDIS_PASSWORD=your_password_here
REDIS_TLS=true
```

### 1.5 Upstash Web Console (Built-in Visualizer) ✨
- Go to your database dashboard
- Click on **"Data Browser"** tab
- You can:
  - ✅ View all keys
  - ✅ See values and TTL
  - ✅ Execute Redis commands
  - ✅ Delete keys manually

**Example: View OTP Keys**
```redis
# In Upstash Console > Data Browser
KEYS otp:*
GET otp:user@example.com
TTL otp:user@example.com
```

---

## Step 2: Setup CloudAMQP (RabbitMQ Free Tier)

### 2.1 Create CloudAMQP Account
1. Go to: https://www.cloudamqp.com/
2. Click **"Sign Up"** (free)
3. Verify your email

### 2.2 Create RabbitMQ Instance
1. Click **"+ Create New Instance"**
2. Choose:
   - **Name**: `auth-service-rabbitmq`
   - **Plan**: **Lemur** (Free - shared instance)
   - **Region**: Choose closest to you
   - **Tags**: optional
3. Click **"Create Instance"**
4. Wait ~30 seconds for provisioning

### 2.3 Get Connection URL
1. Click on your instance name
2. Copy the **AMQP URL**:
```
amqps://username:password@hawk.rmq.cloudamqp.com/instance-name
```

### 2.4 Update .env File
```env
RABBITMQ_URL=amqps://username:password@YOUR_INSTANCE.rmq.cloudamqp.com/instance-name
```

### 2.5 CloudAMQP Management UI (Built-in Visualizer) ✨
1. In your instance dashboard, click **"RabbitMQ Manager"**
2. Opens RabbitMQ Management Console
3. You can:
   - ✅ View queues and messages
   - ✅ See message rates & connections
   - ✅ Browse messages in queue
   - ✅ Manually publish/consume

**Navigation:**
- **Overview**: General stats
- **Queues**: See `email_queue` and message count
- **Exchanges**: Message routing
- **Connections**: Active connections from your app

**Example: Monitor Email Queue**
```
1. Go to "Queues" tab
2. Click on "email_queue"
3. You'll see:
   - Messages ready
   - Messages unacknowledged
   - Publish/Deliver rates
4. Click "Get messages" to view actual message content
```

---

## Step 3: Local Redis Visualizer (Redis Commander)

We've already installed Redis Commander! Use it to visualize **both Upstash and local Redis**.

### 3.1 Start Redis Commander
```powershell
npm run redis-ui
```

Or directly:
```powershell
npx redis-commander
```

### 3.2 Access Web UI
```
Open browser: http://localhost:8081
```

### 3.3 Connect to Upstash Redis
1. Click the **"+"** icon (top left) to add connection
2. Fill in:
   - **Label**: Upstash Auth Service
   - **Host**: your-endpoint.upstash.io
   - **Port**: 6379
   - **Password**: your_upstash_password
   - **TLS**: ✓ Check this!
3. Click **"Add Connection"**

### 3.4 What You Can Do
- ✅ Browse all keys in real-time
- ✅ View key values and types
- ✅ Set/Edit/Delete keys
- ✅ Monitor TTL (expiration)
- ✅ Execute Redis commands
- ✅ Search keys with patterns

**Example: Monitor OTP Keys**
```
1. In Redis Commander, look for keys starting with "otp:"
2. Click on a key to see:
   - Value (the OTP code)
   - TTL (time until expiration)
   - Type (string)
```

---

## Step 4: Verify Configuration

### 4.1 Final .env File Should Look Like:
```env
PORT=5000
MONGO_URL=mongodb+srv://ankits0057_db_user:...@cluster0.tmdoi0v.mongodb.net/?appName=Cluster0

# Upstash Redis
REDIS_URL=redis://default:YOUR_PASSWORD@YOUR_ENDPOINT.upstash.io:6379

# CloudAMQP RabbitMQ
RABBITMQ_URL=amqps://username:password@YOUR_INSTANCE.rmq.cloudamqp.com/instance-name

# JWT Configuration
JWT_SECRET=THISISTHESAFEST26SECRETKEYYO
JWT_EXPIRES_IN=7d
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
JWT_REFRESH_EXPIRES_IN=30d

# OTP Configuration
OTP_EXPIRY_MINUTES=5
```

### 4.2 Test Connections

**Create a test script:**
```powershell
# Create test-connections.js
```

```javascript
require('dotenv').config();
const Redis = require('ioredis');
const amqp = require('amqplib');

async function testConnections() {
  // Test Redis
  try {
    const redis = new Redis(process.env.REDIS_URL);
    await redis.ping();
    console.log('✅ Redis (Upstash) connected successfully!');
    await redis.quit();
  } catch (error) {
    console.error('❌ Redis connection failed:', error.message);
  }

  // Test RabbitMQ
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL);
    console.log('✅ RabbitMQ (CloudAMQP) connected successfully!');
    await conn.close();
  } catch (error) {
    console.error('❌ RabbitMQ connection failed:', error.message);
  }
}

testConnections();
```

**Run test:**
```powershell
node test-connections.js
```

---

## 📊 Visualization Summary

### Redis Visualization Options:
1. **Upstash Console** (Built-in) - https://console.upstash.com/
2. **Redis Commander** (Local app) - http://localhost:8081
3. **RedisInsight** (Optional desktop app) - https://redis.com/redis-enterprise/redis-insight/

### RabbitMQ Visualization:
1. **CloudAMQP Manager** (Built-in) - Access from CloudAMQP dashboard
2. **RabbitMQ Management UI** - Embedded in CloudAMQP

---

## 🎯 Quick Access URLs

After setup, bookmark these:

| Service | URL | Purpose |
|---------|-----|---------|
| Upstash Console | https://console.upstash.com/ | Manage Redis, view data |
| CloudAMQP Dashboard | https://customer.cloudamqp.com/ | Manage RabbitMQ |
| Redis Commander | http://localhost:8081 | Local Redis GUI |
| RabbitMQ Manager | Link in CloudAMQP instance | Queue visualization |

---

## 🔍 Monitoring Your OTP Flow

### See OTP Creation & Storage:
1. **User logs in** → Check server console for generated OTP
2. **Redis Commander** → See `otp:user@example.com` key created
3. **Upstash Console** → View same key with TTL countdown
4. **Wait 5 minutes** → Key auto-expires (TTL reaches 0)

### See Email Queue:
1. **OTP sent** → Server logs "Email message sent to queue"
2. **CloudAMQP Manager** → Go to Queues → See `email_queue` message count increase
3. **Email consumed** (when you build email service) → Message count decreases

---

## 💡 Pro Tips

1. **Free Tier Limits:**
   - Upstash: 10,000 commands/day
   - CloudAMQP: Shared instance (sufficient for development)

2. **Don't commit .env:**
   - Already in .gitignore
   - Never share API credentials

3. **Production Ready:**
   - Both services have paid plans for production
   - Upstash auto-scales
   - CloudAMQP has dedicated plans

4. **Backup:**
   - Save your connection URLs securely
   - Both dashboards show credentials anytime

---

**Next:** See [COMPLETE_TESTING_GUIDE.md](./COMPLETE_TESTING_GUIDE.md) for step-by-step API testing!

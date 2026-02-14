// Quick Connection Test for Upstash Redis & CloudAMQP
// Run this after configuring .env to verify connections

require('dotenv').config();
const Redis = require('ioredis');
const amqp = require('amqplib');

console.log('\n🧪 Testing Cloud Service Connections...\n');

async function testRedis() {
  try {
    console.log('📡 Testing Redis (Upstash)...');
    
    const redis = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL)
      : new Redis({
          host: process.env.REDIS_HOST,
          port: parseInt(process.env.REDIS_PORT),
          password: process.env.REDIS_PASSWORD,
          tls: process.env.REDIS_TLS === 'true' ? {} : undefined,
        });

    // Test connection
    const pong = await redis.ping();
    console.log('   ✅ Redis connected! PONG:', pong);

    // Test write
    await redis.set('test:connection', 'Hello from Auth Service!', 'EX', 60);
    console.log('   ✅ Write test successful');

    // Test read
    const value = await redis.get('test:connection');
    console.log('   ✅ Read test successful. Value:', value);

    // Test TTL
    const ttl = await redis.ttl('test:connection');
    console.log('   ✅ TTL test successful. Expires in:', ttl, 'seconds');

    // Cleanup
    await redis.del('test:connection');
    await redis.quit();

    console.log('   ✅ Redis (Upstash) - ALL TESTS PASSED!\n');
    return true;
  } catch (error) {
    console.error('   ❌ Redis connection failed!');
    console.error('   Error:', error.message);
    console.error('\n   💡 Troubleshooting:');
    console.error('   - Check REDIS_URL in .env');
    console.error('   - Verify Upstash credentials');
    console.error('   - Ensure TLS is enabled for Upstash\n');
    return false;
  }
}

async function testRabbitMQ() {
  try {
    console.log('📡 Testing RabbitMQ (CloudAMQP)...');

    // Connect
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    console.log('   ✅ RabbitMQ connected!');

    // Create channel
    const channel = await connection.createChannel();
    console.log('   ✅ Channel created');

    // Assert queue
    const testQueue = 'test_connection_queue';
    await channel.assertQueue(testQueue, { durable: true });
    console.log('   ✅ Queue created:', testQueue);

    // Send test message
    const testMessage = {
      test: true,
      message: 'Hello from Auth Service!',
      timestamp: new Date().toISOString(),
    };
    channel.sendToQueue(testQueue, Buffer.from(JSON.stringify(testMessage)), {
      persistent: true,
    });
    console.log('   ✅ Test message sent');

    // Consume message
    const msg = await new Promise((resolve) => {
      channel.consume(testQueue, (message) => {
        if (message) {
          channel.ack(message);
          resolve(JSON.parse(message.content.toString()));
        }
      });
    });
    console.log('   ✅ Test message received:', msg.message);

    // Cleanup
    await channel.deleteQueue(testQueue);
    console.log('   ✅ Test queue deleted');

    await channel.close();
    await connection.close();

    console.log('   ✅ RabbitMQ (CloudAMQP) - ALL TESTS PASSED!\n');
    return true;
  } catch (error) {
    console.error('   ❌ RabbitMQ connection failed!');
    console.error('   Error:', error.message);
    console.error('\n   💡 Troubleshooting:');
    console.error('   - Check RABBITMQ_URL in .env');
    console.error('   - Verify CloudAMQP credentials');
    console.error('   - URL should start with amqps:// (not amqp://)\n');
    return false;
  }
}

async function runAllTests() {
  console.log('═══════════════════════════════════════════════════════');
  console.log('  Cloud Services Connection Test');
  console.log('═══════════════════════════════════════════════════════\n');

  const redisSuccess = await testRedis();
  const rabbitSuccess = await testRabbitMQ();

  console.log('═══════════════════════════════════════════════════════');
  console.log('  Test Summary');
  console.log('═══════════════════════════════════════════════════════');
  console.log(`  Redis (Upstash):       ${redisSuccess ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`  RabbitMQ (CloudAMQP):  ${rabbitSuccess ? '✅ PASS' : '❌ FAIL'}`);
  console.log('═══════════════════════════════════════════════════════\n');

  if (redisSuccess && rabbitSuccess) {
    console.log('🎉 All connections successful! You\'re ready to start the service.\n');
    console.log('Next steps:');
    console.log('  1. Run: npm run dev');
    console.log('  2. Run: npm run redis-ui (optional - for visualization)');
    console.log('  3. See COMPLETE_TESTING_GUIDE.md for API testing\n');
  } else {
    console.log('⚠️  Some connections failed. Fix the errors above before proceeding.\n');
    process.exit(1);
  }
}

runAllTests();

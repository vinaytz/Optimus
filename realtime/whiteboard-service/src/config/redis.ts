import { createClient } from 'redis';
import { config } from './index';

const redisUrl = process.env.REDIS_URL;
const redisClient = redisUrl
  ? createClient({ url: redisUrl })
  : createClient({
      socket: {
        host: config.redisHost,
        port: config.redisPort,
      },
    });

redisClient.on('error', (err) => console.error('❌ Redis Client Error:', err));
redisClient.on('connect', () => console.log('✅ Redis connected successfully'));

export const connectRedis = async (): Promise<void> => {
  try {
    await redisClient.connect();
  } catch (error) {
    console.error('❌ Redis connection error:', error);
    // Don't exit - Redis is optional for caching
  }
};

export { redisClient };

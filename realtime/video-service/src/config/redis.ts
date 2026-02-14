import { createClient } from 'redis';
import { config } from './index';
import logger from './logger';

const redisUrl = process.env.REDIS_URL;
const redisClient = redisUrl
  ? createClient({ url: redisUrl })
  : createClient({
      socket: {
        host: config.redisHost,
        port: config.redisPort,
      },
    });

redisClient.on('error', (err) => logger.error('❌ Redis Client Error:', err));
redisClient.on('connect', () => logger.info('✅ Redis connected successfully'));

export const connectRedis = async (): Promise<void> => {
  try {
    await redisClient.connect();
  } catch (error) {
    logger.warn('⚠️ Redis connection failed, continuing without cache:', error);
  }
};

export { redisClient };

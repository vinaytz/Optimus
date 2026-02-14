import { createClient } from 'redis';
import { config } from './index';
import logger from './logger';

const redisClient = createClient({
  url: config.redisUrl,
});

redisClient.on('error', (error) => {
  logger.error('Redis error:', error);
});

redisClient.on('connect', () => {
  logger.info('✅ Connected to Redis');
});

export const connectRedis = async (): Promise<void> => {
  try {
    await redisClient.connect();
  } catch (error) {
    logger.error('❌ Redis connection error:', error);
    throw error;
  }
};

export default redisClient;

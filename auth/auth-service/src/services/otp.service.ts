import redisClient from "../config/redis";

const OTP_EXPIRY_SECONDS = parseInt(process.env.OTP_EXPIRY_MINUTES || "5") * 60; // 5 minutes

/**
 * Generate a random 6-digit OTP
 */
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

/**
 * Store OTP in Redis with TTL (Time To Live)
 * @param email - User's email
 * @param otp - Generated OTP
 */
export const storeOTP = async (email: string, otp: string): Promise<void> => {
  const key = `otp:${email}`;
  await redisClient.setex(key, OTP_EXPIRY_SECONDS, otp);
  console.log(`OTP stored for ${email} with ${OTP_EXPIRY_SECONDS}s expiry`);
};

/**
 * Verify OTP from Redis
 * @param email - User's email
 * @param otp - OTP to verify
 * @returns boolean - true if OTP is valid, false otherwise
 */
export const verifyOTP = async (email: string, otp: string): Promise<boolean> => {
  const key = `otp:${email}`;
  const storedOTP = await redisClient.get(key);

  if (!storedOTP) {
    return false; // OTP expired or doesn't exist
  }

  if (storedOTP === otp) {
    // OTP is valid, delete it from Redis (one-time use)
    await redisClient.del(key);
    return true;
  }

  return false; // OTP doesn't match
};

/**
 * Delete OTP from Redis
 * @param email - User's email
 */
export const deleteOTP = async (email: string): Promise<void> => {
  const key = `otp:${email}`;
  await redisClient.del(key);
};

import rateLimit from 'express-rate-limit';
import { config } from '../config';
import logger from '../config/logger';

/**
 * Default rate limiter for all API routes.
 */
export const defaultLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
  handler: (_req, res, _next, options) => {
    logger.warn(`Rate limit exceeded for IP: ${_req.ip}`);
    res.status(429).json(options.message);
  },
});

/**
 * Stricter rate limiter for auth endpoints (login, register, OTP).
 * 30 requests per 15 minutes to prevent brute force.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts, please try again later.',
    code: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
  handler: (_req, res, _next, options) => {
    logger.warn(`Auth rate limit exceeded for IP: ${_req.ip}`);
    res.status(429).json(options.message);
  },
});

/**
 * Aggressive rate limiter for sensitive endpoints (password reset, OTP verify).
 * 10 requests per 15 minutes.
 */
export const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many attempts. Please wait before trying again.',
    code: 'STRICT_RATE_LIMIT_EXCEEDED',
  },
});

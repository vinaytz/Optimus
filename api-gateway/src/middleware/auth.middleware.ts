import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserPayload } from '../types';
import logger from '../config/logger';

/**
 * JWT Authentication Middleware
 *
 * Verifies Bearer token and attaches user payload to request.
 * Forwards the decoded user info as X-User-* headers to downstream services.
 */
export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Access token required',
      code: 'TOKEN_MISSING',
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    req.user = decoded;

    // Forward user info to downstream services via headers
    req.headers['x-user-id'] = decoded.userId;
    req.headers['x-user-email'] = decoded.email;
    req.headers['x-user-role'] = decoded.role;
    if (decoded.name) {
      req.headers['x-user-name'] = decoded.name;
    }
    if (decoded.organizationId) {
      req.headers['x-user-org'] = decoded.organizationId;
    }

    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      res.status(401).json({
        success: false,
        message: 'Token has expired',
        code: 'TOKEN_EXPIRED',
      });
      return;
    }

    logger.warn('Invalid token attempt:', { error: error.message });
    res.status(403).json({
      success: false,
      message: 'Invalid or malformed token',
      code: 'TOKEN_INVALID',
    });
  }
};

/**
 * Optional auth - attaches user if token present, doesn't block if missing.
 */
export const optionalAuth = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (token) {
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
      req.user = decoded;
      req.headers['x-user-id'] = decoded.userId;
      req.headers['x-user-email'] = decoded.email;
      req.headers['x-user-role'] = decoded.role;
    } catch {
      // Token invalid, continue without user
    }
  }

  next();
};

/**
 * Role-based authorization middleware factory.
 */
export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
        code: 'AUTH_REQUIRED',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
        code: 'INSUFFICIENT_ROLE',
      });
      return;
    }

    next();
  };
};

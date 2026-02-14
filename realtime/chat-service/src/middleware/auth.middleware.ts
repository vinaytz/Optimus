import { Request, Response, NextFunction } from 'express';
import { Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserPayload } from '../types';
import logger from '../config/logger';

/**
 * Express middleware for JWT authentication
 */
export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    res.status(401).json({ message: 'Access token required' });
    return;
  }

  try {
    jwt.verify(token, config.jwtSecret, (err: any, decoded: any) => {
      if (err) {
        return res.status(403).json({ message: 'Invalid or expired token' });
      }

      req.user = decoded as UserPayload;
      next();
    });
  } catch (error) {
    logger.error('Token verification error:', error);
    res.status(403).json({ message: 'Invalid token' });
  }
};

/**
 * Socket.io middleware for JWT authentication
 */
export const authenticateSocket = (socket: Socket, next: (err?: Error) => void): void => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication token required'));
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    socket.data.user = decoded;
    next();
  } catch (error) {
    logger.error('Socket authentication error:', error);
    next(new Error('Invalid or expired token'));
  }
};

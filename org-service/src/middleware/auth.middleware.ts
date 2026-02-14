import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { UserPayload } from "../types";

/**
 * JWT authentication middleware.
 * Verifies Bearer token; also accepts X-User-* headers from API gateway.
 */
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    // Option 1: Forwarded user from gateway
    const gatewayUserId = req.headers["x-user-id"] as string;
    const gatewayRole = req.headers["x-user-role"] as string;
    const gatewayEmail = req.headers["x-user-email"] as string;

    if (gatewayUserId && gatewayRole && gatewayEmail) {
      req.user = {
        userId: gatewayUserId,
        email: gatewayEmail,
        role: gatewayRole as UserPayload["role"],
      };
      return next();
    }

    // Option 2: Direct JWT verification
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;

    if (!token) {
      res.status(401).json({ success: false, message: "Access token required" });
      return;
    }

    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    req.user = decoded;
    next();
  } catch (error: any) {
    if (error.name === "TokenExpiredError") {
      res.status(401).json({ success: false, message: "Token expired" });
      return;
    }
    res.status(401).json({ success: false, message: "Invalid token" });
  }
};

/**
 * Role-based authorization.
 */
export const authorize = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required: ${roles.join(" or ")}`,
      });
      return;
    }
    next();
  };
};

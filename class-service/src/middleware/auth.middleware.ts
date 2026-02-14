import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config";
import { UserPayload } from "../types";

/**
 * Authenticate via gateway-injected X-User-* headers, falling back to direct JWT.
 */
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  // 1. Check gateway-injected headers
  const gatewayUserId = req.headers["x-user-id"] as string | undefined;
  if (gatewayUserId) {
    req.user = {
      userId: gatewayUserId,
      email: (req.headers["x-user-email"] as string) || "",
      role: (req.headers["x-user-role"] as UserPayload["role"]) || "student",
      organizationIds: req.headers["x-user-orgs"]
        ? (req.headers["x-user-orgs"] as string).split(",")
        : [],
    };
    return next();
  }

  // 2. Direct JWT fallback
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token) {
    res.status(401).json({ success: false, message: "No token provided" });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
};

/**
 * Role-based authorization factory.
 */
export const authorize = (...roles: UserPayload["role"][]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, message: "Not authenticated" });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(" or ")}`,
      });
      return;
    }
    next();
  };
};

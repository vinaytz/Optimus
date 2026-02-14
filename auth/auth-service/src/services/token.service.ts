import jwt from "jsonwebtoken";
import crypto from "crypto";
import RefreshToken from "../models/refresh-token.model";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  organizationIds?: string[];
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

/* ------------------------------------------------------------------ */
/*  Access Token                                                       */
/* ------------------------------------------------------------------ */

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, process.env.JWT_SECRET as string, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  } as jwt.SignOptions);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, process.env.JWT_SECRET as string) as TokenPayload;
};

/* ------------------------------------------------------------------ */
/*  Refresh Token (stored in DB for revocation support)                */
/* ------------------------------------------------------------------ */

export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET as string, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  } as jwt.SignOptions);
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(
    token,
    process.env.JWT_REFRESH_SECRET as string
  ) as TokenPayload;
};

/**
 * Create a token pair (access + refresh) and persist the refresh token.
 */
export const createTokenPair = async (
  payload: TokenPayload,
  userAgent?: string,
  ipAddress?: string
): Promise<TokenPair> => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // Store refresh token in DB
  const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || "30d";
  const daysMatch = expiresIn.match(/^(\d+)d$/);
  const days = daysMatch ? parseInt(daysMatch[1]) : 30;

  await RefreshToken.create({
    userId: payload.userId,
    token: refreshToken,
    userAgent,
    ipAddress,
    expiresAt: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
  });

  return { accessToken, refreshToken };
};

/**
 * Rotate a refresh token — revoke old, issue new pair.
 */
export const rotateRefreshToken = async (
  oldToken: string,
  userAgent?: string,
  ipAddress?: string
): Promise<TokenPair> => {
  // Verify the old token
  const payload = verifyRefreshToken(oldToken);

  // Find and revoke the old token in DB
  const stored = await RefreshToken.findOne({
    token: oldToken,
    isRevoked: false,
  });

  if (!stored) {
    // Potential token reuse attack — revoke ALL tokens for this user
    await RefreshToken.updateMany(
      { userId: payload.userId },
      { isRevoked: true }
    );
    throw new Error("Refresh token reuse detected");
  }

  stored.isRevoked = true;
  await stored.save();

  // Issue a new pair
  return createTokenPair(
    {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      organizationIds: payload.organizationIds,
    },
    userAgent,
    ipAddress
  );
};

/**
 * Revoke all refresh tokens for a user (e.g., on password change or logout-all).
 */
export const revokeAllUserTokens = async (userId: string): Promise<void> => {
  await RefreshToken.updateMany({ userId, isRevoked: false }, { isRevoked: true });
};

/**
 * Generate a random hex token (for password reset, invite tokens, etc.).
 */
export const generateRandomToken = (): string => {
  return crypto.randomBytes(32).toString("hex");
};


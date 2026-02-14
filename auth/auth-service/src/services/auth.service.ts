import { hash, compare } from "bcrypt";
import User, { IUser } from "../models/user.model";
import { generateOTP, storeOTP, verifyOTP } from "./otp.service";
import {
  createTokenPair,
  rotateRefreshToken,
  revokeAllUserTokens,
  generateRandomToken,
  TokenPair,
} from "./token.service";
import {
  sendOTPEmail,
  sendWelcomeEmail,
  sendTeacherInviteEmail,
  sendPasswordResetEmail,
} from "./email-producer.service";
import redisClient from "../config/redis";

const SALT_ROUNDS = 12;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30 * 60 * 1000; // 30 minutes

/* ================================================================== */
/*  REGISTRATION                                                       */
/* ================================================================== */

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  role: "org_owner" | "student";
  phone?: string;
}

export const registerUser = async (
  input: RegisterInput
): Promise<{ user: IUser; message: string }> => {
  const { name, email, password, role, phone } = input;

  // Check for existing user
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError("Email already registered", 409);
  }

  const hashedPassword = await hash(password, SALT_ROUNDS);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role,
    phone,
    isVerified: false,
    isActive: true,
  });

  // Send welcome email
  await sendWelcomeEmail(email, name).catch((err) =>
    console.error("Welcome email failed:", err)
  );

  // Generate and send OTP for email verification
  const otp = generateOTP();
  await storeOTP(email, otp);
  await sendOTPEmail(email, otp).catch((err) =>
    console.error("Registration OTP email failed:", err)
  );
  console.log(`[DEV] OTP for ${email}: ${otp}`);

  return { user, message: "Registration successful. Please verify your email." };
};

/* ================================================================== */
/*  LOGIN (OTP-based for org_owner & student)                          */
/* ================================================================== */

export const loginWithOTP = async (
  email: string,
  password: string
): Promise<{ message: string; email: string }> => {
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!user.isActive) {
    throw new AppError("Account is deactivated. Contact support.", 403);
  }

  // Check account lock
  if (user.lockUntil && user.lockUntil > new Date()) {
    const minsLeft = Math.ceil(
      (user.lockUntil.getTime() - Date.now()) / 60000
    );
    throw new AppError(
      `Account locked. Try again in ${minsLeft} minutes.`,
      423
    );
  }

  // Verify password
  const isValid = await compare(password, user.password);
  if (!isValid) {
    // Increment failed attempts
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.loginAttempts = 0;
    }
    await user.save();
    throw new AppError("Invalid credentials", 401);
  }

  // Reset failed attempts on valid password
  if (user.loginAttempts > 0) {
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();
  }

  // Generate and send OTP
  const otp = generateOTP();
  await storeOTP(email, otp);
  await sendOTPEmail(email, otp).catch((err) =>
    console.error("OTP email failed:", err)
  );

  console.log(`[DEV] OTP for ${email}: ${otp}`);

  return { message: "OTP sent to your email", email };
};

/* ================================================================== */
/*  REQUEST OTP (standalone — for resend / after registration)         */
/* ================================================================== */

export const requestOTPForUser = async (
  email: string
): Promise<{ message: string; email: string }> => {
  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal whether the email exists
    return { message: "If the email is registered, an OTP has been sent.", email };
  }

  if (!user.isActive) {
    throw new AppError("Account is deactivated. Contact support.", 403);
  }

  const otp = generateOTP();
  await storeOTP(email, otp);
  await sendOTPEmail(email, otp).catch((err) =>
    console.error("OTP email failed:", err)
  );

  console.log(`[DEV] OTP for ${email}: ${otp}`);

  return { message: "OTP sent to your email", email };
};

/* ================================================================== */
/*  VERIFY OTP → Issue Tokens                                          */
/* ================================================================== */

export const verifyOTPAndLogin = async (
  email: string,
  otp: string,
  userAgent?: string,
  ipAddress?: string
): Promise<{ user: Partial<IUser>; tokens: TokenPair }> => {
  const isValid = await verifyOTP(email, otp);
  if (!isValid) {
    throw new AppError("Invalid or expired OTP", 401);
  }

  const user = await User.findOne({ email });
  if (!user) {
    throw new AppError("User not found", 404);
  }

  // Mark as verified on first successful OTP
  if (!user.isVerified) {
    user.isVerified = true;
    await user.save();
  }

  // Build token payload
  const organizationIds = user.organizations
    .filter((o) => o.isActive)
    .map((o) => o.organizationId.toString());

  const tokens = await createTokenPair(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationIds,
    },
    userAgent,
    ipAddress
  );

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      organizations: user.organizations,
      mustChangePassword: user.mustChangePassword,
    },
    tokens,
  };
};

/* ================================================================== */
/*  TEACHER LOGIN (direct credentials, no OTP)                         */
/* ================================================================== */

export const teacherLogin = async (
  email: string,
  password: string,
  userAgent?: string,
  ipAddress?: string
): Promise<{ user: Partial<IUser>; tokens: TokenPair }> => {
  const user = await User.findOne({ email, role: "teacher" }).select(
    "+password"
  );
  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  if (!user.isActive) {
    throw new AppError("Account deactivated. Contact your organization.", 403);
  }

  // Check lock
  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new AppError("Account locked. Try again later.", 423);
  }

  const isValid = await compare(password, user.password);
  if (!isValid) {
    user.loginAttempts = (user.loginAttempts || 0) + 1;
    if (user.loginAttempts >= MAX_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.loginAttempts = 0;
    }
    await user.save();
    throw new AppError("Invalid credentials", 401);
  }

  // Reset attempts
  user.loginAttempts = 0;
  user.lockUntil = undefined;
  if (!user.isVerified) user.isVerified = true;
  await user.save();

  const organizationIds = user.organizations
    .filter((o) => o.isActive)
    .map((o) => o.organizationId.toString());

  const tokens = await createTokenPair(
    {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      organizationIds,
    },
    userAgent,
    ipAddress
  );

  return {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      organizations: user.organizations,
      mustChangePassword: user.mustChangePassword,
    },
    tokens,
  };
};

/* ================================================================== */
/*  INVITE TEACHER (org owner creates teacher account)                 */
/* ================================================================== */

interface InviteTeacherInput {
  name: string;
  email: string;
  password?: string; // Optional: if provided, use it; otherwise generate temp
  organizationId: string;
  invitedByUserId: string;
}

export const inviteTeacher = async (
  input: InviteTeacherInput
): Promise<{ user: IUser; tempPassword: string }> => {
  const { name, email, password, organizationId, invitedByUserId } = input;

  // Check if user already exists
  let user = await User.findOne({ email });

  if (user) {
    // User exists — check if already in this org
    const alreadyMember = user.organizations.some(
      (o) => o.organizationId.toString() === organizationId
    );
    if (alreadyMember) {
      throw new AppError("User is already a member of this organization", 409);
    }

    // Add to the new organization
    user.organizations.push({
      organizationId: organizationId as any,
      role: "teacher",
      joinedAt: new Date(),
      isActive: true,
    });
    await user.save();

    // Notify via email
    await sendTeacherInviteEmail(email, name, "").catch(() => {});

    return { user, tempPassword: "(existing account — no new password)" };
  }

  // New user — use provided password or generate temp password
  const tempPassword = password || generateRandomToken().slice(0, 12);
  const hashedPassword = await hash(tempPassword, SALT_ROUNDS);

  user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: "teacher",
    isVerified: true, // org-invited teachers are pre-verified
    isActive: true,
    isInvited: true,
    mustChangePassword: password ? false : true, // Only require password change if auto-generated
    invitedBy: invitedByUserId as any,
    organizations: [
      {
        organizationId: organizationId as any,
        role: "teacher",
        joinedAt: new Date(),
        isActive: true,
      },
    ],
  });

  // Send invite email with temp credentials
  await sendTeacherInviteEmail(email, name, tempPassword).catch((err) =>
    console.error("Teacher invite email failed:", err)
  );

  return { user, tempPassword };
};

/* ================================================================== */
/*  CHANGE PASSWORD                                                    */
/* ================================================================== */

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> => {
  const user = await User.findById(userId).select("+password");
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const isValid = await compare(currentPassword, user.password);
  if (!isValid) {
    throw new AppError("Current password is incorrect", 401);
  }

  user.password = await hash(newPassword, SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;
  await user.save();

  // Revoke all existing refresh tokens (force re-login on other devices)
  await revokeAllUserTokens(userId);
};

/* ================================================================== */
/*  FORGOT / RESET PASSWORD                                            */
/* ================================================================== */

export const forgotPassword = async (email: string): Promise<void> => {
  const user = await User.findOne({ email });
  if (!user) {
    // Don't reveal whether email exists
    return;
  }

  const resetToken = generateRandomToken();
  const key = `reset:${resetToken}`;

  // Store in Redis with 1 hour TTL
  await redisClient.setex(key, 3600, user._id.toString());

  await sendPasswordResetEmail(email, user.name, resetToken).catch((err) =>
    console.error("Reset email failed:", err)
  );
};

export const resetPassword = async (
  token: string,
  newPassword: string
): Promise<void> => {
  const key = `reset:${token}`;
  const userId = await redisClient.get(key);

  if (!userId) {
    throw new AppError("Invalid or expired reset token", 400);
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.password = await hash(newPassword, SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  user.mustChangePassword = false;
  await user.save();

  // Cleanup
  await redisClient.del(key);
  await revokeAllUserTokens(userId);
};

/* ================================================================== */
/*  REFRESH TOKEN                                                      */
/* ================================================================== */

export const refreshAccessToken = async (
  oldRefreshToken: string,
  userAgent?: string,
  ipAddress?: string
): Promise<TokenPair> => {
  return rotateRefreshToken(oldRefreshToken, userAgent, ipAddress);
};

/* ================================================================== */
/*  LOGOUT                                                             */
/* ================================================================== */

export const logout = async (userId: string): Promise<void> => {
  await revokeAllUserTokens(userId);
};

/* ================================================================== */
/*  PROFILE                                                            */
/* ================================================================== */

export const getProfile = async (userId: string): Promise<IUser> => {
  const user = await User.findById(userId)
    .select("-password")
    .populate("organizations.organizationId", "name logo");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const updateProfile = async (
  userId: string,
  updates: { name?: string; phone?: string; avatar?: string }
): Promise<IUser> => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $set: updates },
    { new: true, runValidators: true }
  ).select("-password");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

/* ================================================================== */
/*  Custom Error Class                                                 */
/* ================================================================== */

export class AppError extends Error {
  statusCode: number;
  code?: string;

  constructor(message: string, statusCode: number, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.name = "AppError";
  }
}

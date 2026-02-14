import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import {
  registerUser,
  loginWithOTP,
  verifyOTPAndLogin,
  requestOTPForUser,
  teacherLogin,
  inviteTeacher,
  changePassword,
  forgotPassword,
  resetPassword,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile,
  AppError,
} from "../services/auth.service";

/* ------------------------------------------------------------------ */
/*  Helper                                                             */
/* ------------------------------------------------------------------ */

const handleError = (res: Response, error: unknown) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      code: error.code,
    });
  }
  console.error("Unexpected error:", error);
  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

/* ================================================================== */
/*  POST /auth/register                                                */
/*  Self-registration for org_owner or student                         */
/* ================================================================== */

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const { user, message } = await registerUser({
      name,
      email,
      password,
      role,
      phone,
    });

    res.status(201).json({
      success: true,
      message,
      data: {
        userId: user._id,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/login                                                   */
/*  OTP-based login for org_owner and student                          */
/* ================================================================== */

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const result = await loginWithOTP(email, password);

    res.status(200).json({
      success: true,
      message: result.message,
      data: { email: result.email },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/verify-otp                                              */
/*  Complete OTP verification → receive JWT tokens                     */
/* ================================================================== */

export const verifyOTP = async (req: Request, res: Response) => {
  try {
    const { email, otp } = req.body;
    const userAgent = req.headers["user-agent"];
    const ipAddress =
      (req.headers["x-forwarded-for"] as string) || req.ip || "";

    const { user, tokens } = await verifyOTPAndLogin(
      email,
      otp,
      userAgent,
      ipAddress
    );

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        user,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/request-otp                                             */
/*  Resend / request a fresh OTP for a given email                     */
/* ================================================================== */

export const requestOTPHandler = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    const result = await requestOTPForUser(email);

    res.status(200).json({
      success: true,
      message: result.message,
      data: { email: result.email },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/teacher-login                                           */
/*  Direct credential login for teachers (no OTP)                      */
/* ================================================================== */

export const teacherLoginHandler = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const userAgent = req.headers["user-agent"];
    const ipAddress =
      (req.headers["x-forwarded-for"] as string) || req.ip || "";

    const { user, tokens } = await teacherLogin(
      email,
      password,
      userAgent,
      ipAddress
    );

    res.status(200).json({
      success: true,
      message: user.mustChangePassword
        ? "Login successful. Please change your temporary password."
        : "Login successful",
      data: { user, tokens },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/invite-teacher                                          */
/*  Org owner creates a teacher account with credentials               */
/* ================================================================== */

export const inviteTeacherHandler = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { name, email, password, organizationId } = req.body;
    const invitedByUserId = req.user!.userId;

    // Verify the requesting user owns this organization
    // (Full ownership check will be in org-service; here we trust the token's role)

    const { user, tempPassword } = await inviteTeacher({
      name,
      email,
      password,
      organizationId,
      invitedByUserId,
    });

    res.status(201).json({
      success: true,
      message: "Teacher created successfully",
      data: {
        userId: user._id,
        email: user.email,
        name: user.name,
        tempPassword, // Only shown to org owner in the response
        mustChangePassword: user.mustChangePassword,
      },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/change-password                                         */
/*  Authenticated user changes their password                          */
/* ================================================================== */

export const changePasswordHandler = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user!.userId;

    await changePassword(userId, currentPassword, newPassword);

    res.status(200).json({
      success: true,
      message: "Password changed successfully. Please log in again.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/forgot-password                                         */
/*  Request password reset email                                       */
/* ================================================================== */

export const forgotPasswordHandler = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    await forgotPassword(email);

    // Always respond 200 to avoid email enumeration
    res.status(200).json({
      success: true,
      message: "If that email is registered, a reset link has been sent.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/reset-password                                          */
/*  Reset password using token from email                              */
/* ================================================================== */

export const resetPasswordHandler = async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;
    await resetPassword(token, newPassword);

    res.status(200).json({
      success: true,
      message: "Password reset successfully. Please log in.",
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/refresh-token                                           */
/*  Rotate refresh token → new access + refresh tokens                 */
/* ================================================================== */

export const refreshTokenHandler = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;
    const userAgent = req.headers["user-agent"];
    const ipAddress =
      (req.headers["x-forwarded-for"] as string) || req.ip || "";

    const tokens = await refreshAccessToken(refreshToken, userAgent, ipAddress);

    res.status(200).json({
      success: true,
      message: "Tokens refreshed",
      data: { tokens },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  POST /auth/logout                                                  */
/*  Revoke all refresh tokens for user                                 */
/* ================================================================== */

export const logoutHandler = async (req: AuthRequest, res: Response) => {
  try {
    await logout(req.user!.userId);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  GET /auth/profile                                                  */
/*  Get authenticated user's profile                                   */
/* ================================================================== */

export const getProfileHandler = async (req: AuthRequest, res: Response) => {
  try {
    const user = await getProfile(req.user!.userId);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  PUT /auth/profile                                                  */
/*  Update authenticated user's profile                                */
/* ================================================================== */

export const updateProfileHandler = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await updateProfile(req.user!.userId, {
      name,
      phone,
      avatar,
    });

    res.status(200).json({
      success: true,
      message: "Profile updated",
      data: { user },
    });
  } catch (error) {
    handleError(res, error);
  }
};

/* ================================================================== */
/*  GET /auth/me                                                       */
/*  Quick token validation — returns minimal user info from JWT        */
/* ================================================================== */

export const me = async (req: AuthRequest, res: Response) => {
  try {
    res.status(200).json({
      success: true,
      data: { user: req.user },
    });
  } catch (error) {
    handleError(res, error);
  }
};



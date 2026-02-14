import express from "express";
import {
  register,
  login,
  verifyOTP,
  requestOTPHandler,
  teacherLoginHandler,
  inviteTeacherHandler,
  changePasswordHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
  refreshTokenHandler,
  logoutHandler,
  getProfileHandler,
  updateProfileHandler,
  me,
} from "../controllers/auth.controller";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  registerValidation,
  loginValidation,
  verifyOTPValidation,
  teacherLoginValidation,
  inviteTeacherValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  refreshTokenValidation,
  updateProfileValidation,
} from "../validators/auth.validator";

const router = express.Router();

/* ------------------------------------------------------------------ */
/*  Public routes (no authentication required)                         */
/* ------------------------------------------------------------------ */

// Register (org_owner or student)
router.post("/register", registerValidation, validate, register);

// Login — sends OTP (for org_owner / student)
router.post("/login", loginValidation, validate, login);

// Verify OTP → receive JWT tokens
router.post("/verify-otp", verifyOTPValidation, validate, verifyOTP);

// Request / Resend OTP
router.post("/request-otp", requestOTPHandler);

// Teacher direct login (org-issued credentials, no OTP)
router.post(
  "/teacher-login",
  teacherLoginValidation,
  validate,
  teacherLoginHandler
);

// Forgot password — sends reset email
router.post(
  "/forgot-password",
  forgotPasswordValidation,
  validate,
  forgotPasswordHandler
);

// Reset password using token
router.post(
  "/reset-password",
  resetPasswordValidation,
  validate,
  resetPasswordHandler
);

// Refresh token rotation
router.post(
  "/refresh-token",
  refreshTokenValidation,
  validate,
  refreshTokenHandler
);

/* ------------------------------------------------------------------ */
/*  Protected routes (authentication required)                         */
/* ------------------------------------------------------------------ */

// Logout (revoke all refresh tokens)
router.post("/logout", authenticate, logoutHandler);

// Token validation / who am I
router.get("/me", authenticate, me);

// Profile
router.get("/profile", authenticate, getProfileHandler);
router.put(
  "/profile",
  authenticate,
  updateProfileValidation,
  validate,
  updateProfileHandler
);

// Change password
router.post(
  "/change-password",
  authenticate,
  changePasswordValidation,
  validate,
  changePasswordHandler
);

/* ------------------------------------------------------------------ */
/*  Org-owner only routes                                              */
/* ------------------------------------------------------------------ */

// Invite teacher (org owner only)
router.post(
  "/invite-teacher",
  authenticate,
  authorize("org_owner"),
  inviteTeacherValidation,
  validate,
  inviteTeacherHandler
);

/* ------------------------------------------------------------------ */
/*  Health check                                                       */
/* ------------------------------------------------------------------ */

router.get("/health", (_req, res) => {
  res.status(200).json({ success: true, service: "auth-service", status: "ok" });
});

// Legacy test endpoint
router.get("/test", (_req, res) => {
  res.send("Auth service working");
});

export default router;

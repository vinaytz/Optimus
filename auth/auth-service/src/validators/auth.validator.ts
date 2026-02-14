import { body, ValidationChain } from "express-validator";

/* ------------------------------------------------------------------ */
/*  Reusable field validators                                          */
/* ------------------------------------------------------------------ */

const nameField = () =>
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be 2–100 characters");

const emailField = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail();

const passwordField = (fieldName = "password") =>
  body(fieldName)
    .notEmpty()
    .withMessage("Password is required")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters")
    .matches(/\d/)
    .withMessage("Password must contain at least one number");

/* ------------------------------------------------------------------ */
/*  Validation chains for each endpoint                                */
/* ------------------------------------------------------------------ */

// POST /auth/register  (org_owner OR student self-registration)
export const registerValidation: ValidationChain[] = [
  nameField(),
  emailField(),
  passwordField(),
  body("role")
    .notEmpty()
    .withMessage("Role is required")
    .isIn(["org_owner", "student"])
    .withMessage("Role must be 'org_owner' or 'student'"),
  body("phone")
    .optional()
    .isMobilePhone("any")
    .withMessage("Invalid phone number"),
];

// POST /auth/login
export const loginValidation: ValidationChain[] = [
  emailField(),
  passwordField(),
];

// POST /auth/verify-otp
export const verifyOTPValidation: ValidationChain[] = [
  emailField(),
  body("otp")
    .notEmpty()
    .withMessage("OTP is required")
    .isLength({ min: 6, max: 6 })
    .withMessage("OTP must be 6 digits")
    .isNumeric()
    .withMessage("OTP must be numeric"),
];

// POST /auth/invite-teacher (org owner adds a teacher)
export const inviteTeacherValidation: ValidationChain[] = [
  nameField(),
  emailField(),
  body("organizationId")
    .notEmpty()
    .withMessage("Organization ID is required")
    .isMongoId()
    .withMessage("Invalid organization ID"),
];

// POST /auth/teacher-login (teacher with org-issued credentials, no OTP)
export const teacherLoginValidation: ValidationChain[] = [
  emailField(),
  passwordField(),
];

// POST /auth/change-password
export const changePasswordValidation: ValidationChain[] = [
  body("currentPassword").notEmpty().withMessage("Current password is required"),
  passwordField("newPassword"),
  body("confirmPassword")
    .notEmpty()
    .withMessage("Confirm password is required")
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error("Passwords do not match");
      }
      return true;
    }),
];

// PUT /auth/profile
export const updateProfileValidation: ValidationChain[] = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be 2–100 characters"),
  body("phone")
    .optional()
    .isMobilePhone("any")
    .withMessage("Invalid phone number"),
  body("avatar").optional().isURL().withMessage("Avatar must be a valid URL"),
];

// POST /auth/refresh-token
export const refreshTokenValidation: ValidationChain[] = [
  body("refreshToken").notEmpty().withMessage("Refresh token is required"),
];

// POST /auth/forgot-password
export const forgotPasswordValidation: ValidationChain[] = [emailField()];

// POST /auth/reset-password
export const resetPasswordValidation: ValidationChain[] = [
  body("token").notEmpty().withMessage("Reset token is required"),
  passwordField("newPassword"),
];

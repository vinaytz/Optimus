import { body, param, query } from "express-validator";

export const createOrderValidator = [
  body("organizationId").isMongoId().withMessage("Invalid organization ID"),
  body("planId").isMongoId().withMessage("Invalid plan ID"),
  body("amount").isInt({ min: 100 }).withMessage("Amount must be at least 100 (₹1)"),
  body("currency").optional().isIn(["INR", "USD"]),
  body("description").optional().trim().isLength({ max: 500 }),
  body("metadata").optional().isObject(),
  body("metadata.planName").optional().isString(),
  body("metadata.classIds").optional().isArray(),
  body("metadata.classIds.*").optional().isMongoId(),
  body("metadata.billingCycle").optional().isIn(["monthly", "quarterly", "yearly", "one_time"]),
  body("metadata.durationDays").optional().isInt({ min: 1 }),
];

export const verifyPaymentValidator = [
  body("razorpayOrderId").notEmpty().withMessage("Razorpay order ID required"),
  body("razorpayPaymentId").notEmpty().withMessage("Razorpay payment ID required"),
  body("razorpaySignature").notEmpty().withMessage("Razorpay signature required"),
];

export const refundValidator = [
  param("paymentId").isMongoId().withMessage("Invalid payment ID"),
  body("amount").optional().isInt({ min: 100 }),
  body("reason").optional().trim().isLength({ max: 500 }),
];

export const orderIdParam = [
  param("orderId").isMongoId().withMessage("Invalid order ID"),
];

export const subscriptionIdParam = [
  param("subscriptionId").isMongoId().withMessage("Invalid subscription ID"),
];

export const paginationQuery = [
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
];

export const revenueQuery = [
  query("organizationId").isMongoId().withMessage("Organization ID required"),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
];

import { body, param, query } from "express-validator";

export const sendNotificationValidator = [
  body("userId").isString().notEmpty().withMessage("userId is required"),
  body("type")
    .isIn([
      "class_reminder", "payment_success", "payment_failed",
      "enrollment", "session_started", "teacher_invite",
      "general", "subscription_expiry",
    ])
    .withMessage("Valid notification type is required"),
  body("title").isString().notEmpty().trim().withMessage("Title is required"),
  body("message").isString().notEmpty().trim().withMessage("Message is required"),
  body("actionUrl").optional().isURL().withMessage("Valid URL required"),
];

export const sendBulkNotificationValidator = [
  body("userIds").isArray({ min: 1 }).withMessage("userIds array required (min 1)"),
  body("userIds.*").isString().notEmpty(),
  body("type")
    .isIn([
      "class_reminder", "payment_success", "payment_failed",
      "enrollment", "session_started", "teacher_invite",
      "general", "subscription_expiry",
    ])
    .withMessage("Valid notification type is required"),
  body("title").isString().notEmpty().trim(),
  body("message").isString().notEmpty().trim(),
];

export const sendEmailValidator = [
  body("to").isEmail().withMessage("Valid email required"),
  body("subject").isString().notEmpty().trim(),
  body("html").isString().notEmpty(),
  body("template").optional().isString(),
];

export const notificationIdParam = [
  param("notificationId").isMongoId().withMessage("Valid notification ID required"),
];

export const paginationQuery = [
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
  query("unreadOnly").optional().isBoolean().toBoolean(),
];

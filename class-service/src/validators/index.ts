import { body, param, query } from "express-validator";

/* ================================================================== */
/*  CLASS VALIDATORS                                                   */
/* ================================================================== */

export const createClassValidator = [
  body("organizationId").isMongoId().withMessage("Invalid organization ID"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ min: 3, max: 200 })
    .withMessage("Title must be 3-200 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ min: 20, max: 5000 })
    .withMessage("Description must be 20-5000 characters"),
  body("subject")
    .trim()
    .notEmpty()
    .withMessage("Subject is required")
    .isLength({ max: 100 }),
  body("tags")
    .optional()
    .isArray({ max: 10 })
    .withMessage("Tags must be an array with max 10 items"),
  body("tags.*").optional().isString().trim(),
  body("thumbnail").optional().isURL().withMessage("Must be a valid URL"),
  body("teacherName")
    .trim()
    .notEmpty()
    .withMessage("Teacher name is required"),
  body("allowedPlanIds").optional().isArray(),
  body("allowedPlanIds.*").optional().isMongoId(),
  body("settings").optional().isObject(),
  body("settings.maxStudents").optional().isInt({ min: 1 }),
  body("settings.isRecordingEnabled").optional().isBoolean(),
  body("settings.isWhiteboardEnabled").optional().isBoolean(),
  body("settings.isChatEnabled").optional().isBoolean(),
  body("settings.isScreenShareEnabled").optional().isBoolean(),
  body("settings.mode").optional().isIn(["scheduled", "on_demand"]),
  body("schedule").optional().isObject(),
  body("schedule.days").optional().isArray(),
  body("schedule.days.*").optional().isInt({ min: 0, max: 6 }),
  body("schedule.startTime")
    .optional()
    .matches(/^\d{2}:\d{2}$/)
    .withMessage("Start time must be HH:mm"),
  body("schedule.endTime")
    .optional()
    .matches(/^\d{2}:\d{2}$/)
    .withMessage("End time must be HH:mm"),
  body("schedule.timezone").optional().isString(),
  body("isPublic").optional().isBoolean(),
];

export const updateClassValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  body("title").optional().trim().isLength({ min: 3, max: 200 }),
  body("description").optional().trim().isLength({ min: 20, max: 5000 }),
  body("subject").optional().trim().isLength({ max: 100 }),
  body("tags").optional().isArray({ max: 10 }),
  body("thumbnail").optional().isURL(),
  body("allowedPlanIds").optional().isArray(),
  body("settings").optional().isObject(),
  body("schedule").optional().isObject(),
  body("isPublic").optional().isBoolean(),
];

export const classIdParam = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
];

export const classSlugParam = [
  param("slug").trim().notEmpty().withMessage("Slug is required"),
];

export const listClassesValidator = [
  query("organizationId").optional().isMongoId(),
  query("teacherId").optional().isMongoId(),
  query("subject").optional().trim().isLength({ max: 100 }),
  query("search").optional().trim().isLength({ max: 100 }),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
  query("sortBy")
    .optional()
    .isIn(["createdAt", "enrolledCount", "avgRating", "title"]),
  query("sortOrder").optional().isIn(["asc", "desc"]),
];

/* ================================================================== */
/*  SESSION VALIDATORS                                                 */
/* ================================================================== */

export const scheduleSessionValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Session title is required")
    .isLength({ min: 3, max: 200 }),
  body("scheduledAt")
    .notEmpty()
    .withMessage("Scheduled time is required")
    .isISO8601()
    .withMessage("Must be a valid ISO 8601 date"),
  body("durationMinutes")
    .isInt({ min: 5, max: 480 })
    .withMessage("Duration must be 5-480 minutes"),
  body("notes").optional().trim().isLength({ max: 2000 }),
];

export const sessionIdParam = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  param("sessionId").isMongoId().withMessage("Invalid session ID"),
];

export const listSessionsValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  query("status").optional().isIn(["scheduled", "live", "completed", "cancelled"]),
  query("from").optional().isISO8601(),
  query("to").optional().isISO8601(),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
];

/* ================================================================== */
/*  ENROLLMENT VALIDATORS                                              */
/* ================================================================== */

export const enrollValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  body("planId").optional().isMongoId(),
  body("paymentId").optional().isString(),
  body("expiresAt").optional().isISO8601(),
];

export const listStudentsValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
];

/* ================================================================== */
/*  MATERIAL VALIDATORS                                                */
/* ================================================================== */

export const addMaterialValidator = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  body("title")
    .trim()
    .notEmpty()
    .withMessage("Title is required")
    .isLength({ max: 200 }),
  body("type")
    .notEmpty()
    .isIn(["pdf", "video", "image", "link", "document", "other"])
    .withMessage("Invalid material type"),
  body("url").notEmpty().isURL().withMessage("URL is required"),
  body("description").optional().trim().isLength({ max: 1000 }),
  body("fileSize").optional().isInt({ min: 0 }),
  body("sessionId").optional().isMongoId(),
  body("sortOrder").optional().isInt({ min: 0 }),
];

export const materialIdParam = [
  param("classId").isMongoId().withMessage("Invalid class ID"),
  param("materialId").isMongoId().withMessage("Invalid material ID"),
];

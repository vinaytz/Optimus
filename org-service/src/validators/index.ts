import { body, param, query } from "express-validator";

/* ================================================================== */
/*  ORGANIZATION VALIDATORS                                            */
/* ================================================================== */

export const createOrgValidator = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Organization name is required")
    .isLength({ min: 3, max: 100 })
    .withMessage("Name must be 3-100 characters"),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ min: 20, max: 2000 })
    .withMessage("Description must be 20-2000 characters"),
  body("category")
    .notEmpty()
    .withMessage("Category is required")
    .isIn([
      "engineering",
      "medical",
      "business",
      "arts",
      "science",
      "technology",
      "language",
      "competitive_exams",
      "school",
      "other",
    ])
    .withMessage("Invalid category"),
  body("contactEmail")
    .trim()
    .notEmpty()
    .withMessage("Contact email is required")
    .isEmail()
    .withMessage("Invalid email"),
  body("logo").optional().isURL().withMessage("Logo must be a valid URL"),
  body("banner").optional().isURL().withMessage("Banner must be a valid URL"),
  body("tags")
    .optional()
    .isArray({ max: 10 })
    .withMessage("Tags must be an array with max 10 items"),
  body("tags.*").optional().isString().trim(),
  body("website")
    .optional()
    .isURL()
    .withMessage("Website must be a valid URL"),
  body("contactPhone").optional().trim(),
  body("address").optional().isObject(),
  body("socialLinks").optional().isObject(),
];

export const updateOrgValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  body("name")
    .optional()
    .trim()
    .isLength({ min: 3, max: 100 })
    .withMessage("Name must be 3-100 characters"),
  body("description")
    .optional()
    .trim()
    .isLength({ min: 20, max: 2000 })
    .withMessage("Description must be 20-2000 characters"),
  body("category")
    .optional()
    .isIn([
      "engineering",
      "medical",
      "business",
      "arts",
      "science",
      "technology",
      "language",
      "competitive_exams",
      "school",
      "other",
    ]),
  body("isPublic").optional().isBoolean(),
  body("tags").optional().isArray({ max: 10 }),
  body("logo").optional().isURL(),
  body("banner").optional().isURL(),
  body("website").optional().isURL(),
];

export const orgIdParam = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
];

export const orgSlugParam = [
  param("slug")
    .trim()
    .notEmpty()
    .withMessage("Slug is required")
    .isSlug()
    .withMessage("Invalid slug format"),
];

export const listOrgsValidator = [
  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Page must be a positive integer")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage("Limit must be 1-50")
    .toInt(),
  query("category")
    .optional()
    .isIn([
      "engineering",
      "medical",
      "business",
      "arts",
      "science",
      "technology",
      "language",
      "competitive_exams",
      "school",
      "other",
    ]),
  query("search").optional().trim().isLength({ max: 100 }),
  query("sortBy")
    .optional()
    .isIn(["rating", "studentCount", "createdAt", "name"]),
  query("sortOrder").optional().isIn(["asc", "desc"]),
];

/* ================================================================== */
/*  MEMBER VALIDATORS                                                  */
/* ================================================================== */

export const addTeacherValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Teacher name is required")
    .isLength({ min: 2, max: 100 }),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Invalid email"),
  body("subjects")
    .optional()
    .isArray()
    .withMessage("Subjects must be an array"),
  body("subjects.*").optional().isString().trim(),
  body("bio")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Bio must be under 500 characters"),
];

export const memberIdParam = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  param("memberId").isMongoId().withMessage("Invalid member ID"),
];

export const updateTeacherValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  body("subjects").optional().isArray(),
  body("subjects.*").optional().isString().trim(),
  body("bio").optional().trim().isLength({ max: 500 }),
];

export const listTeachersValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
];

/* ================================================================== */
/*  PLAN VALIDATORS                                                    */
/* ================================================================== */

export const createPlanValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Plan name is required")
    .isLength({ min: 2, max: 100 }),
  body("description")
    .trim()
    .notEmpty()
    .withMessage("Description is required")
    .isLength({ min: 10, max: 1000 }),
  body("price")
    .isInt({ min: 0 })
    .withMessage("Price must be a non-negative integer (in smallest currency unit)"),
  body("currency")
    .optional()
    .isIn(["INR", "USD"])
    .withMessage("Currency must be INR or USD"),
  body("billingCycle")
    .notEmpty()
    .isIn(["monthly", "quarterly", "yearly", "one_time"])
    .withMessage("Invalid billing cycle"),
  body("durationDays")
    .isInt({ min: 1 })
    .withMessage("Duration must be at least 1 day"),
  body("features").optional().isArray(),
  body("features.*").optional().isString().trim(),
  body("maxStudents").optional().isInt({ min: 1 }),
  body("isFeatured").optional().isBoolean(),
  body("sortOrder").optional().isInt({ min: 0 }),
];

export const updatePlanValidator = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  param("planId").isMongoId().withMessage("Invalid plan ID"),
  body("name").optional().trim().isLength({ min: 2, max: 100 }),
  body("description").optional().trim().isLength({ min: 10, max: 1000 }),
  body("price").optional().isInt({ min: 0 }),
  body("features").optional().isArray(),
  body("maxStudents").optional().isInt({ min: 1 }),
  body("isActive").optional().isBoolean(),
  body("isFeatured").optional().isBoolean(),
  body("sortOrder").optional().isInt({ min: 0 }),
];

export const planIdParam = [
  param("orgId").isMongoId().withMessage("Invalid organization ID"),
  param("planId").isMongoId().withMessage("Invalid plan ID"),
];

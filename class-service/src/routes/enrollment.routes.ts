import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as enrollCtrl from "../controllers/enrollment.controller";
import * as v from "../validators";

const router = Router({ mergeParams: true }); // gets :classId from parent

/**
 * PROTECTED — enroll student
 */
router.post(
  "/",
  authenticate,
  authorize("student"),
  v.enrollValidator,
  validate,
  enrollCtrl.enrollStudent
);

/**
 * PROTECTED — cancel own enrollment
 */
router.delete(
  "/",
  authenticate,
  authorize("student"),
  enrollCtrl.cancelEnrollment
);

/**
 * PROTECTED — check enrollment status
 */
router.get(
  "/me",
  authenticate,
  enrollCtrl.checkEnrollment
);

/**
 * PROTECTED — list enrolled students (teacher/org_owner)
 */
router.get(
  "/students",
  authenticate,
  authorize("teacher", "org_owner"),
  v.listStudentsValidator,
  validate,
  enrollCtrl.listEnrolledStudents
);

/**
 * PROTECTED — student's enrolled classes (not nested)
 */

export default router;

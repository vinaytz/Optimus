import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as memberController from "../controllers/member.controller";
import * as v from "../validators";

const router = Router({ mergeParams: true }); // mergeParams to get :orgId from parent

/**
 * PROTECTED — list teachers (any authenticated)
 */
router.get(
  "/",
  authenticate,
  v.listTeachersValidator,
  validate,
  memberController.listTeachers
);

/**
 * PROTECTED — teacher detail
 */
router.get(
  "/:memberId",
  authenticate,
  v.memberIdParam,
  validate,
  memberController.getTeacherDetail
);

/**
 * PROTECTED — add teacher (org_owner only)
 */
router.post(
  "/",
  authenticate,
  authorize("org_owner"),
  v.addTeacherValidator,
  validate,
  memberController.addTeacher
);

/**
 * PROTECTED — remove teacher (org_owner only)
 */
router.delete(
  "/:memberId",
  authenticate,
  authorize("org_owner"),
  v.memberIdParam,
  validate,
  memberController.removeTeacher
);

/**
 * PROTECTED — teacher updates own profile
 */
router.put(
  "/me",
  authenticate,
  authorize("teacher"),
  v.updateTeacherValidator,
  validate,
  memberController.updateTeacherProfile
);

/**
 * PROTECTED — get all orgs the current user belongs to
 */
router.get(
  "/me/memberships",
  authenticate,
  memberController.getMyMemberships
);

export default router;

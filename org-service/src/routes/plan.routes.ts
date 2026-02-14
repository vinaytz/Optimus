import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as planController from "../controllers/plan.controller";
import * as v from "../validators";

const router = Router({ mergeParams: true }); // gets :orgId from parent

/**
 * PUBLIC — list plans for an org
 */
router.get("/", planController.listPlans);

/**
 * PUBLIC — get single plan
 */
router.get("/:planId", v.planIdParam, validate, planController.getPlanById);

/**
 * PROTECTED — create plan (org_owner)
 */
router.post(
  "/",
  authenticate,
  authorize("org_owner"),
  v.createPlanValidator,
  validate,
  planController.createPlan
);

/**
 * PROTECTED — update plan (org_owner)
 */
router.put(
  "/:planId",
  authenticate,
  authorize("org_owner"),
  v.updatePlanValidator,
  validate,
  planController.updatePlan
);

/**
 * PROTECTED — deactivate plan (org_owner)
 */
router.delete(
  "/:planId",
  authenticate,
  authorize("org_owner"),
  v.planIdParam,
  validate,
  planController.deactivatePlan
);

export default router;

import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as orgController from "../controllers/organization.controller";
import * as v from "../validators";

const router = Router();

/**
 * PUBLIC
 */
router.get("/", v.listOrgsValidator, validate, orgController.listOrganizations);
router.get("/slug/:slug", v.orgSlugParam, validate, orgController.getOrganizationBySlug);
router.get("/:orgId", v.orgIdParam, validate, orgController.getOrganizationById);

/**
 * PROTECTED — org_owner
 */
router.post(
  "/",
  authenticate,
  authorize("org_owner"),
  v.createOrgValidator,
  validate,
  orgController.createOrganization
);

router.put(
  "/:orgId",
  authenticate,
  authorize("org_owner"),
  v.updateOrgValidator,
  validate,
  orgController.updateOrganization
);

router.delete(
  "/:orgId",
  authenticate,
  authorize("org_owner"),
  v.orgIdParam,
  validate,
  orgController.deactivateOrganization
);

/**
 * PROTECTED — my orgs
 */
router.get(
  "/me/owned",
  authenticate,
  authorize("org_owner"),
  orgController.getMyOrganizations
);

export default router;

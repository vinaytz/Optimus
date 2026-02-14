import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as classCtrl from "../controllers/class.controller";
import * as v from "../validators";

const router = Router();

/**
 * PUBLIC
 */
router.get("/", v.listClassesValidator, validate, classCtrl.listClasses);
router.get("/slug/:slug", v.classSlugParam, validate, classCtrl.getClassBySlug);
router.get("/:classId", v.classIdParam, validate, classCtrl.getClassById);

/**
 * PROTECTED — teacher's own classes
 */
router.get(
  "/me/teaching",
  authenticate,
  authorize("teacher", "org_owner"),
  classCtrl.getTeacherClasses
);

/**
 * PROTECTED — create class (teacher or org_owner)
 */
router.post(
  "/",
  authenticate,
  authorize("teacher", "org_owner"),
  v.createClassValidator,
  validate,
  classCtrl.createClass
);

/**
 * PROTECTED — update class (teacher)
 */
router.put(
  "/:classId",
  authenticate,
  authorize("teacher", "org_owner"),
  v.updateClassValidator,
  validate,
  classCtrl.updateClass
);

/**
 * PROTECTED — deactivate class
 */
router.delete(
  "/:classId",
  authenticate,
  authorize("teacher", "org_owner"),
  v.classIdParam,
  validate,
  classCtrl.deactivateClass
);

/* ================================================================== */
/*  MATERIALS (nested under /classes/:classId)                         */
/* ================================================================== */

router.get(
  "/:classId/materials",
  v.classIdParam,
  validate,
  classCtrl.listMaterials
);

router.post(
  "/:classId/materials",
  authenticate,
  authorize("teacher", "org_owner"),
  v.addMaterialValidator,
  validate,
  classCtrl.addMaterial
);

router.delete(
  "/:classId/materials/:materialId",
  authenticate,
  authorize("teacher", "org_owner"),
  v.materialIdParam,
  validate,
  classCtrl.removeMaterial
);

export default router;

import { Router } from "express";
import { authenticate, authorize } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import * as sessionCtrl from "../controllers/session.controller";
import * as v from "../validators";

const router = Router({ mergeParams: true }); // gets :classId from parent

/**
 * PUBLIC — list sessions
 */
router.get("/", v.listSessionsValidator, validate, sessionCtrl.listSessions);

/**
 * PUBLIC — check if class has a live session
 */
router.get("/live", sessionCtrl.getLiveSession);

/**
 * PROTECTED — get session detail
 */
router.get(
  "/:sessionId",
  authenticate,
  v.sessionIdParam,
  validate,
  sessionCtrl.getSessionById
);

/**
 * PROTECTED — schedule session (teacher)
 */
router.post(
  "/",
  authenticate,
  authorize("teacher", "org_owner"),
  v.scheduleSessionValidator,
  validate,
  sessionCtrl.scheduleSession
);

/**
 * PROTECTED — start session (teacher)
 */
router.post(
  "/:sessionId/start",
  authenticate,
  authorize("teacher", "org_owner"),
  v.sessionIdParam,
  validate,
  sessionCtrl.startSession
);

/**
 * PROTECTED — end session (teacher)
 */
router.post(
  "/:sessionId/end",
  authenticate,
  authorize("teacher", "org_owner"),
  v.sessionIdParam,
  validate,
  sessionCtrl.endSession
);

/**
 * PROTECTED — cancel session (teacher)
 */
router.post(
  "/:sessionId/cancel",
  authenticate,
  authorize("teacher", "org_owner"),
  v.sessionIdParam,
  validate,
  sessionCtrl.cancelSession
);

/**
 * PROTECTED — join session (any authenticated user)
 */
router.post(
  "/:sessionId/join",
  authenticate,
  v.sessionIdParam,
  validate,
  sessionCtrl.joinSession
);

/**
 * PROTECTED — leave session
 */
router.post(
  "/:sessionId/leave",
  authenticate,
  v.sessionIdParam,
  validate,
  sessionCtrl.leaveSession
);

export default router;

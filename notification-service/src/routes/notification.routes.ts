import { Router } from "express";
import { authenticate } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  sendNotificationValidator,
  sendBulkNotificationValidator,
  sendEmailValidator,
  notificationIdParam,
  paginationQuery,
} from "../validators";
import {
  getMyNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
  deleteNotification,
  deleteAllRead,
  sendNotification,
  sendBulkNotification,
  sendEmailDirect,
  queueEmail,
} from "../controllers/notification.controller";

const router = Router();

// ── User-facing (authenticated) ──────────────────
router.get("/me", authenticate, paginationQuery, validate, getMyNotifications);
router.get("/me/unread-count", authenticate, getUnreadCount);
router.patch("/:notificationId/read", authenticate, notificationIdParam, validate, markRead);
router.patch("/read-all", authenticate, markAllRead);
router.delete("/:notificationId", authenticate, notificationIdParam, validate, deleteNotification);
router.delete("/read", authenticate, deleteAllRead);

// ── Internal / service-to-service ────────────────
router.post("/send", sendNotificationValidator, validate, sendNotification);
router.post("/send-bulk", sendBulkNotificationValidator, validate, sendBulkNotification);
router.post("/email/send", sendEmailValidator, validate, sendEmailDirect);
router.post("/email/queue", sendEmailValidator, validate, queueEmail);

export default router;

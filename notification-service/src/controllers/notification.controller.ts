import { Request, Response, NextFunction } from "express";
import { notificationService } from "../services/notification.service";
import { sendEmail } from "../services/email.service";
import { publishToQueue } from "../services/rabbitmq.service";
import { EmailLog } from "../models/email-log.model";
import logger from "../config/logger";

// ── In-app notifications ─────────────────────────

export const getMyNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const unreadOnly = req.query.unreadOnly === "true";

    const result = await notificationService.getByUser(userId, page, limit, unreadOnly);
    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const count = await notificationService.getUnreadCount(req.user!.userId);
    res.json({ success: true, data: { unread: count } });
  } catch (error) { next(error); }
};

export const markRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const notification = await notificationService.markRead(req.params.notificationId, req.user!.userId);
    if (!notification) { res.status(404).json({ success: false, message: "Notification not found" }); return; }
    res.json({ success: true, data: notification });
  } catch (error) { next(error); }
};

export const markAllRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const count = await notificationService.markAllRead(req.user!.userId);
    res.json({ success: true, data: { marked: count } });
  } catch (error) { next(error); }
};

export const deleteNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const deleted = await notificationService.deleteNotification(req.params.notificationId, req.user!.userId);
    if (!deleted) { res.status(404).json({ success: false, message: "Notification not found" }); return; }
    res.json({ success: true, message: "Notification deleted" });
  } catch (error) { next(error); }
};

export const deleteAllRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const count = await notificationService.deleteAllRead(req.user!.userId);
    res.json({ success: true, data: { deleted: count } });
  } catch (error) { next(error); }
};

// ── Internal endpoints (service-to-service) ──────

export const sendNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userId, type, title, message, metadata, actionUrl } = req.body;
    const notification = await notificationService.create({ userId, type, title, message, metadata, actionUrl });
    res.status(201).json({ success: true, data: notification });
  } catch (error) { next(error); }
};

export const sendBulkNotification = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { userIds, type, title, message, metadata, actionUrl } = req.body;
    const count = await notificationService.createBulk(userIds, { type, title, message, metadata, actionUrl });
    res.status(201).json({ success: true, data: { sent: count } });
  } catch (error) { next(error); }
};

export const sendEmailDirect = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { to, subject, html, template } = req.body;

    const emailLog = await EmailLog.create({
      to,
      subject,
      template: template || "direct",
      body: html,
      status: "queued",
    });

    await sendEmail(to, subject, html);
    emailLog.status = "sent";
    emailLog.sentAt = new Date();
    emailLog.attempts = 1;
    await emailLog.save();

    res.json({ success: true, message: "Email sent" });
  } catch (error) { next(error); }
};

export const queueEmail = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { to, subject, html, template, metadata, userId, notificationType, notificationTitle } = req.body;
    const published = await publishToQueue("email_queue", {
      to, subject, body: html, template: template || "generic", metadata, userId, notificationType, notificationTitle,
    });
    if (!published) {
      res.status(500).json({ success: false, message: "Failed to queue email" });
      return;
    }
    res.json({ success: true, message: "Email queued" });
  } catch (error) { next(error); }
};

import { Notification, INotification } from "../models/notification.model";
import logger from "../config/logger";

interface CreateNotificationInput {
  userId: string;
  type: INotification["type"];
  title: string;
  message: string;
  metadata?: Record<string, any>;
  actionUrl?: string;
}

class NotificationService {
  async create(input: CreateNotificationInput): Promise<INotification> {
    const notification = await Notification.create(input);
    logger.debug(`Notification created for user ${input.userId}: ${input.type}`);
    return notification;
  }

  async createBulk(userIds: string[], data: Omit<CreateNotificationInput, "userId">): Promise<number> {
    const docs = userIds.map((userId) => ({ ...data, userId }));
    const result = await Notification.insertMany(docs);
    logger.info(`Bulk notifications created for ${result.length} users`);
    return result.length;
  }

  async getByUser(
    userId: string,
    page: number = 1,
    limit: number = 20,
    unreadOnly: boolean = false
  ): Promise<{ notifications: INotification[]; total: number; unread: number }> {
    const filter: any = { userId };
    if (unreadOnly) filter.isRead = false;

    const [notifications, total, unread] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    return { notifications: notifications as unknown as INotification[], total, unread };
  }

  async markRead(notificationId: string, userId: string): Promise<INotification | null> {
    return Notification.findOneAndUpdate(
      { _id: notificationId, userId },
      { isRead: true, readAt: new Date() },
      { new: true }
    );
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await Notification.updateMany(
      { userId, isRead: false },
      { isRead: true, readAt: new Date() }
    );
    return result.modifiedCount;
  }

  async getUnreadCount(userId: string): Promise<number> {
    return Notification.countDocuments({ userId, isRead: false });
  }

  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const result = await Notification.deleteOne({ _id: notificationId, userId });
    return result.deletedCount > 0;
  }

  async deleteAllRead(userId: string): Promise<number> {
    const result = await Notification.deleteMany({ userId, isRead: true });
    return result.deletedCount;
  }
}

export const notificationService = new NotificationService();

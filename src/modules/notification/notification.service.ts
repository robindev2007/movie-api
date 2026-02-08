import { prisma } from "@/core/database";
import { executePaginatedQuery } from "@/core/database/builders/queryBuilder";
import type {
  NotificationSelect,
  NotificationWhereInput,
} from "@/prisma/generated/models";
import { EmailProvider } from "@/providers/email/email.provider";
import { PushProvider } from "@/providers/notification/push.provider";
import type { Request } from "express";
import type { SendNotificationT } from "./notification.types";

const getAllNotifications = async (req: Request) => {
  return await executePaginatedQuery<
    NotificationSelect,
    NotificationWhereInput
  >(
    req,
    prisma.notification,
    {
      customFilters(req, where) {
        where.userId = req.user?.id;
      },
    },
    {
      id: true,
      createdAt: true,
      isRead: true,
      title: true,
      message: true,
      type: true,
      metadata: true,
      isForAllUsers: true,
      priority: true,
    },
  );
};

const sendNotification = async (payload: SendNotificationT) => {
  const {
    userId,
    title,
    message,
    type,
    metadata,
    channels = { inApp: true, push: true, email: false },
  } = payload;

  // 1. Always Save to DB (In-App) if enabled
  let dbNotification = null;
  if (channels.inApp) {
    dbNotification = await prisma.notification.create({
      data: { userId, title, message, type, metadata },
    });
  }

  // 2. Conditional: Push Notification (Mobile/Web)
  if (channels.push && userId) {
    await PushProvider.sendToUser(userId, {
      title,
      body: message,
      data: { type, ...metadata },
    });
  }

  // 3. Conditional: Email
  if (channels.email && userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (user?.email) {
      await EmailProvider.sendEmail({
        to: user.email,
        subject: title,
        html: `<p>${message}</p>`,
      });
    }
  }

  return dbNotification;
};

// Helper for Admin Broadcasts
const broadcastToAdmins = async (title: string, message: string) => {
  return await prisma.notification.create({
    data: { title, message, type: "ADMIN_ALERT", isForAdmins: true },
  });
};

const markAllAsRead = async (userId: string) => {
  await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
};

export const NotificationService = {
  sendNotification,
  broadcastToAdmins,
  getAllNotifications,
  markAllAsRead,
};

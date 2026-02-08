/* =======================
   QUEUE NAMES
======================= */

export const QUEUE_NAMES = {
  SEND_EMAIL: "email-queue",
  NOTIFICATION: "notification-queue",
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

/* =======================
   EMAIL QUEUE
======================= */

export type EmailJobName = "send";

export interface SendEmailJob {
  to: string;
  subject: string;
  template: string;
  data: Record<string, unknown>;
}

/* =======================
   NOTIFICATION QUEUE
======================= */

export type NotificationJobName = "push";

export interface PushNotificationJob {
  userId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

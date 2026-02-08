export type SendNotificationT = {
  userId?: string;
  title: string;
  message: string;
  type: string;
  metadata?: Record<string, any>;
  channels: {
    inApp: boolean;
    push?: boolean;
    email?: boolean;
  };
};

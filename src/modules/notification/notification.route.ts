import { authorize } from "@/shared/middlewares/auth.middleware";
import { Router } from "express";
import { NotificationController } from "./notification.controller";

const router = Router();

router.get(
  "/",
  authorize("LOGGED_IN"),
  NotificationController.getAllNotifications,
);

router.patch(
  "/mark-all-read",
  authorize("LOGGED_IN"),
  NotificationController.markAllAsRead,
);

export const NotificationRoutes = router;

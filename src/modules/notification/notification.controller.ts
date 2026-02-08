import { HTTP_STATUS_CODES } from "@/shared/constants";
import handleController from "@/shared/utils/controller.utils";
import sendResponse from "@/shared/utils/response.utils";
import { NotificationService } from "./notification.service";

const getAllNotifications = handleController(async (req, res) => {
  const result = await NotificationService.getAllNotifications(req);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "Notifications retrieved successfully",
    data: result,
  });
});

const markAllAsRead = handleController(async (req, res) => {
  await NotificationService.markAllAsRead(req.user!.id);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "All notifications marked as read successfully",
  });
});

export const NotificationController = { getAllNotifications, markAllAsRead };

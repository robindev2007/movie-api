import { logger } from "@/core/logger";
import { HTTP_STATUS_CODES } from "@/shared/constants";
import handleController from "@/shared/utils/controller.utils";
import sendResponse from "@/shared/utils/response.utils";
import { UserService } from "./user.service";

const updateProfile = handleController(async (req, res) => {
  const result = await UserService.updateProfile(req.user!.id, req.body);
  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.CREATED,
    success: true,
    message: "User updated successfully",
    data: result,
  });
});

const getAllUsers = handleController(async (req, res) => {
  const result = await UserService.getAllUsers(req);

  return sendResponse(res, {
    statusCode: 200,
    ...result,
    message: "Pets retrieved successfully",
  });
});

const getUserById = handleController(async (req, res) => {
  const { id } = req.params;
  const result = await UserService.getUserById(id as string, req.user!);

  return sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "User retrieved successfully",
    data: result,
  });
});
const getMe = handleController(async (req, res) => {
  logger.error("Getting me for user id:", req.user!.id);
  const result = await UserService.getUserById(req.user?.id!, req.user!);

  return sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "Profile retrieved successfully",
    data: result,
  });
});

const deleteMyself = handleController(async (req, res) => {
  await UserService.deleteMyself(req.user!.id);

  return sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "Profile deleted successfully",
  });
});

const updateAvailability = handleController(async (req, res) => {
  const result = await UserService.updateAvailability(req.user!.id, req.body);

  return sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    message: "Availability updated successfully",
    data: result,
  });
});

export const UserController = {
  getMe,
  getAllUsers,
  getUserById,
  deleteMyself,
  updateProfile,
  updateAvailability,
};

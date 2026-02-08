import { authorize } from "@/shared/middlewares/auth.middleware";
import {
  cacheResponse,
  invalidateCache,
} from "@/shared/middlewares/cache.middleware";
import {
  FILE_TYPES,
  uploadSingle,
} from "@/shared/middlewares/upload.middleware";
import validateRequest from "@/shared/middlewares/validateRequest.middleware";
import { Router } from "express";
import { UserController } from "./user.controller";
import { UserValidation } from "./user.validation";

const router = Router();

router.patch(
  "/update-profile",
  authorize("USER"),
  uploadSingle("image", {
    allowedTypes: FILE_TYPES.IMAGES,
    maxSize: "5mb",
    required: true,
  }),
  validateRequest(UserValidation.updateProfile),
  invalidateCache(["user"]),
  UserController.updateProfile,
);

router.get(
  "/me",
  authorize("LOGGED_IN"),
  cacheResponse((req) => ["user", `user:${req.user?.id}`]),
  UserController.getMe,
);

router.get("/", authorize("SUPER_ADMIN"), UserController.getAllUsers);

router.get("/:id", authorize("LOGGED_IN"), UserController.getUserById);

router.delete(
  "/delete",
  invalidateCache(["user"]),
  authorize("LOGGED_IN"),
  UserController.deleteMyself,
);

router.patch(
  "/availability",
  authorize("PROFESSIONAL"),
  validateRequest(UserValidation.updateAvailability),
  invalidateCache(["user"]),
  UserController.updateAvailability,
);

export const UserRoutes = router;

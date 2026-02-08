import validateRequest from "@/shared/middlewares/validateRequest.middleware";
import { Router } from "express";
import { AuthController } from "./auth.controller";
import { AuthValidation } from "./auth.validation";
import { authorize } from "@/shared/middlewares/auth.middleware";

const routes = Router();

routes.post(
  "/login",
  validateRequest(AuthValidation.loginWithOtp),
  AuthController.loginWithOtp,
);

routes.post(
  "/sign-up",
  validateRequest(AuthValidation.signUpWithOtp),
  AuthController.signUpWithOtp,
);

routes.post(
  "/verify-account",
  validateRequest(AuthValidation.verifyOtp),
  AuthController.verifyOtp,
);

routes.post(
  "/forgot",
  validateRequest(AuthValidation.forgotPass),
  AuthController.forgotPasswordSendOtp,
);

routes.post(
  "/forgot/verify",
  validateRequest(AuthValidation.verifyOtp),
  AuthController.verifyForgotPassword,
);

routes.post(
  "/forgot/reset",
  validateRequest(AuthValidation.resetPass),
  AuthController.resetPasswordWithOtp,
);

routes.patch(
  "/change-password",
  authorize("LOGGED_IN"),
  validateRequest(AuthValidation.changePassword),
  AuthController.changePassword,
);

routes.post(
  "/logout",
  authorize("LOGGED_IN"),
  validateRequest(AuthValidation.logout),
  AuthController.logout,
);

export const AuthRoutes = routes;

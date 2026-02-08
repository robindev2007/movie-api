import { HTTP_STATUS_CODES } from "@/shared/constants";
import handleController from "@/shared/utils/controller.utils";
import sendResponse from "@/shared/utils/response.utils";
import { AuthService } from "./auth.service";

const signUpWithOtp = handleController(async (req, res) => {
  const result = await AuthService.signUpWithOtp(req.body);
  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    message: result.message || "User registered successfully",
    data: result,
  });
});

const loginWithOtp = handleController(async (req, res) => {
  const result = await AuthService.loginWithOtp(req.body);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    message: result?.message || "User logged in successfully",
    data: result,
  });
});

const verifyOtp = handleController(async (req, res) => {
  const result = await AuthService.verifyAccount({
    email: req.body.email,
    otp: req.body.otp,
  });

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    message: "Account verified successfully",
    data: result,
  });
});

const forgotPasswordSendOtp = handleController(async (req, res) => {
  const result = await AuthService.forgotPasswordSendOtp(
    req.body.email as string,
  );

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    data: result,
  });
});

const verifyForgotPassword = handleController(async (req, res) => {
  const result = await AuthService.verifyForgotPassword({
    email: req.body.email,
    otp: req.body.otp,
  });

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    data: result,
  });
});

const resetPasswordWithOtp = handleController(async (req, res) => {
  const result = await AuthService.resetPasswordWithOtp(
    req.user!.id,
    req.body.password,
  );

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    success: true,
    data: result,
  });
});

const changePassword = handleController(async (req, res) => {
  await AuthService.changePassword(req.user!.id, req.body);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    message: "Password changed successfully",
  });
});

const logout = handleController(async (req, res) => {
  await AuthService.logOut(req.user!.id, req.body);

  sendResponse(res, {
    statusCode: HTTP_STATUS_CODES.OK,
    data: "Logged Out successfully",
  });
});

export const AuthController = {
  signUpWithOtp,
  loginWithOtp,
  verifyOtp,
  forgotPasswordSendOtp,
  verifyForgotPassword,
  resetPasswordWithOtp,
  changePassword,
  logout,
};

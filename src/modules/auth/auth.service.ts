import { prisma } from "@/core/database";
import AppError from "@/core/errors/AppError";
import { HTTP_STATUS_CODES } from "@/shared/constants";

import { config } from "@/config";
import { OtpService } from "../otp/otp.service";
import { AuthUtils } from "./auth.utils";
import type { AuthInputType } from "./auth.validation";

const isDevelopment = config.server.isDev;

/**
 * Handle User Login
 */
const loginWithOtp = async (payload: AuthInputType["loginWithOtpPayload"]) => {
  payload.email = payload.email.toLocaleLowerCase().trim();
  const user = await prisma.user.findUnique({
    where: { email: payload.email },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      passwordHashed: true,
      isDeleted: true,
      phone: true,
      isAccountVerified: true,
    },
  });

  // 1. Check if user exists
  if (!user) {
    throw new AppError("Invalid credentials", HTTP_STATUS_CODES.NOT_FOUND);
  }

  // 2. Check if user is deleted
  if (user.isDeleted) {
    throw new AppError("User account is deleted", HTTP_STATUS_CODES.FORBIDDEN);
  }

  if (!user.isAccountVerified) {
    // Resend OTP for verification
    const otpResponse = await OtpService.sendOtp({
      identifier: user.email,
      purpose: "VERIFY_EMAIL", // From your OtpPurpose enum
      channel: "EMAIL",
    });

    return {
      message: "New OTP has been sent to your email.",
      isAccountVerified: false,
      redirectToOtpVerifyPage: true,
      ...(isDevelopment && { otpResponse }),
    };
  }

  // 3. Compare Password
  const isPasswordValid = await AuthUtils.password.compare(
    payload.password,
    user.passwordHashed,
  );

  if (!isPasswordValid) {
    throw new AppError("Invalid credentials", HTTP_STATUS_CODES.UNAUTHORIZED);
  }

  // 4. Generate Tokens
  const accessToken = await AuthUtils.token.generate(
    { id: user.id, email: user.email, role: user.role },
    "1d",
  );

  if (payload.fcmToken)
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        fcmTokens: { push: payload.fcmToken },
      },
    });

  // Remove sensitive data before returning
  const { passwordHashed, ...userWithoutPassword } = user;

  return {
    user: userWithoutPassword,
    accessToken,
    message: "Logged in successfully",
  };
};

/**
 * Handle User Registration
 */
const signUpWithOtp = async (
  payload: AuthInputType["signUpWithOtpPayload"],
) => {
  payload.email = payload.email.toLowerCase().trim();

  const { email, password, firstName, lastName, city } = payload;

  // 1. Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: { email },
    select: { id: true, isAccountVerified: true },
  });

  if (existingUser) {
    if (!existingUser.isAccountVerified) {
      const otpResponse = await OtpService.sendOtp({
        identifier: email,
        purpose: "VERIFY_EMAIL",
        channel: "EMAIL",
        userId: existingUser.id,
      });

      return {
        message: "New OTP has been sent to your email.",
        isAccountVerified: false,
        ...(isDevelopment && { otpResponse }),
      };
    }

    throw new AppError("User already exists", HTTP_STATUS_CODES.CONFLICT);
  }

  // 2. Hash password
  const hashedPassword = await AuthUtils.password.hash(password);

  // 3. Create User + ProviderProfile + AvailableDays + TimeSlots
  const newUser = await prisma.user.create({
    data: {
      email,
      firstName,
      lastName,
      passwordHashed: hashedPassword,
      role: payload.isProvider ? "PROFESSIONAL" : "USER",
      city: city ?? "",

      ...(payload.isProvider && payload.businessName
        ? {
            providerProfile: {
              create: {
                businessName: payload.businessName,

                availableDays: {
                  create:
                    payload.availableDays?.map((day) => ({
                      isActive: day.isActive ?? true,
                      isAvailableFullDay: day.isAvailableFullDay ?? false,

                      timeSlots: day.isAvailableFullDay
                        ? undefined
                        : {
                            create:
                              day.timeSlots?.map((slot) => ({
                                startTime: slot.startTime,
                                endTime: slot.endTime,
                              })) ?? [],
                          },
                    })) ?? [],
                },
              },
            },
          }
        : {}),
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
    },
  });

  // 4. Send verification OTP
  const otpResponse = await OtpService.sendOtp({
    identifier: email,
    purpose: "VERIFY_EMAIL",
    channel: "EMAIL",
    userId: newUser.id,
  });

  return {
    message: "User registered successfully. Please verify your email.",
    user: newUser,
    ...(isDevelopment && { otpResponse }),
  };
};

const verifyAccount = async (payload: AuthInputType["verifyOtpPayload"]) => {
  payload.email = payload.email.toLocaleLowerCase().trim();
  const otpResult = await OtpService.verifyOtp({
    identifier: payload.email,
    code: payload.otp,
    purpose: "VERIFY_EMAIL", // From your OtpPurpose enum
    channel: "EMAIL",
  });

  if (!otpResult.success) {
    throw new AppError("Invalid or expired OTP", HTTP_STATUS_CODES.BAD_REQUEST);
  }

  // 2. Update the User record to mark them as verified
  const user = await prisma.user.update({
    where: { email: payload.email },
    data: { isAccountVerified: true },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      passwordHashed: true,
      phone: true,
    },
  });

  // 3. Generate tokens so they are logged in immediately after verifying
  const accessToken = await AuthUtils.token.generate(
    { id: user.id, email: user.email, role: user.role },
    "1d",
  );

  return {
    user,
    accessToken,
  };
};

const forgotPasswordSendOtp = async (email: string) => {
  const user = await prisma.user.findUnique({
    where: {
      email: email.toLocaleLowerCase().trim(),
    },
    select: {
      id: true,
      isDeleted: true,
    },
  });
  // 1. Check if user exists
  if (!user) {
    throw new AppError(
      "User with this email do not found",
      HTTP_STATUS_CODES.NOT_FOUND,
    );
  }
  // 2. Check if user is deleted
  if (user.isDeleted) {
    throw new AppError("User account is deleted", HTTP_STATUS_CODES.FORBIDDEN);
  }

  const otpResponse = await OtpService.sendOtp({
    identifier: email,
    purpose: "PASSWORD_RESET",
    channel: "EMAIL",
    userId: user.id,
  });

  return {
    message:
      "Otp sent successfully. Please verify your email to change password.",
    ...(isDevelopment && { otpResponse }),
    isAccountVerified: false,
  };
};

const verifyForgotPassword = async (
  payload: AuthInputType["verifyOtpPayload"],
) => {
  payload.email = payload.email.toLocaleLowerCase().trim();
  const otpResult = await OtpService.verifyOtp({
    identifier: payload.email,
    code: payload.otp,
    purpose: "PASSWORD_RESET", // From your OtpPurpose enum
    channel: "EMAIL",
  });

  if (!otpResult.success) {
    throw new AppError("Invalid or expired OTP", HTTP_STATUS_CODES.BAD_REQUEST);
  }

  // 3. Generate tokens so they are logged in immediately after verifying
  const accessToken = await AuthUtils.token.generate(
    {
      id: otpResult.user!.id,
      email: otpResult.user!.email,
      role: otpResult.user!.role,
    },
    "5m",
  );

  return accessToken;
};

const resetPasswordWithOtp = async (email: string, password: string) => {
  // 2. Hash the password
  const hashedPassword = await AuthUtils.password.hash(password);

  // 3. change password in user table
  const updatedUser = await prisma.user.update({
    where: {
      email,
    },
    data: {
      passwordHashed: hashedPassword,
      isAccountVerified: true,
    },
  });

  if (!updatedUser) {
    throw new AppError("Invalid credentials", HTTP_STATUS_CODES.UNAUTHORIZED);
  }

  return {
    message: "Password updated successfully. Please login.",
    isAccountVerified: true,
  };
};

const changePassword = async (
  userId: string,
  payload: AuthInputType["changePasswordPayload"],
) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      passwordHashed: true,
    },
  });

  if (!user) {
    throw new AppError("User does not exist", HTTP_STATUS_CODES.NOT_FOUND);
  }

  const oldPasswordMatched = await AuthUtils.password.compare(
    payload.oldPassword,
    user.passwordHashed,
  );

  if (!oldPasswordMatched) {
    throw new AppError(
      "Old password does not match.",
      HTTP_STATUS_CODES.UNAUTHORIZED,
    );
  }

  const passwordHashed = await AuthUtils.password.hash(payload.newPassword);

  const newPasswordMatched = await AuthUtils.password.compare(
    payload.oldPassword,
    passwordHashed,
  );

  if (newPasswordMatched) {
    throw new AppError(
      "New password cannot be old password",
      HTTP_STATUS_CODES.NOT_ACCEPTABLE,
    );
  }

  return await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      passwordHashed,
    },
    select: {
      id: true,
    },
  });
};

const logOut = async (
  userId: string,
  payload: AuthInputType["logoutPayload"],
) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      fcmTokens: true,
    },
  });

  if (!user) {
    throw new AppError("User does not exist", HTTP_STATUS_CODES.NOT_FOUND);
  }

  const updatedFcmToken = user.fcmTokens.filter(
    (token) => token !== payload.fcmToken,
  );

  await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      fcmTokens: updatedFcmToken,
    },
  });
};

export const AuthService = {
  loginWithOtp,
  signUpWithOtp,
  verifyAccount,
  forgotPasswordSendOtp,
  verifyForgotPassword,
  resetPasswordWithOtp,
  changePassword,
  logOut,
};

import type { OtpChannel, OtpPurpose } from "@/prisma/generated/enums";

export type SendOtpInput = {
  identifier: string;
  purpose: OtpPurpose;
  channel: OtpChannel;
  userId?: string;
  ipAddress?: string;
  userAgent?: string;
};

export type VerifyOtpInput = {
  identifier: string;
  purpose: OtpPurpose;
  channel: OtpChannel;
  code: string;
};

import bcrypt from "bcrypt";
import { randomInt } from "crypto";
import { OTP_CODE_LENGTH, OTP_EXPIRY_MINUTES } from "./otp.constants";

export const generateOtpCode = (): string => {
  const min = 10 ** (OTP_CODE_LENGTH - 1);
  const max = 10 ** OTP_CODE_LENGTH - 1;
  return randomInt(min, max).toString();
};

export const hashOtp = async (code: string): Promise<string> => {
  return bcrypt.hash(code, 10);
};

export const compareOtp = async (
  code: string,
  hash: string,
): Promise<boolean> => {
  return bcrypt.compare(code, hash);
};

export const getOtpExpiryDate = (): Date => {
  return new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
};

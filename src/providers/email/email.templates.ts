import type { OtpPurpose } from "@/prisma/generated/enums";

const SUBJECT_MAP: Record<OtpPurpose, string> = {
  VERIFY_EMAIL: "Verify your email",
  LOGIN: "Your login code",
  PASSWORD_RESET: "Reset your password",
};

export const otpEmailTemplate = (code: string, purpose: OtpPurpose) => {
  return {
    subject: SUBJECT_MAP[purpose],
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>${SUBJECT_MAP[purpose]}</h2>
        <p>Your verification code is:</p>
        <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">
          ${code}
        </p>
        <p>This code will expire in 5 minutes.</p>
      </div>
    `,
    text: `Your verification code is ${code}. This code will expire in 5 minutes.`,
  };
};

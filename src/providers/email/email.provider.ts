import { config } from "@/config";
import AppError from "@/core/errors/AppError";
import type { OtpPurpose } from "@/prisma/generated/enums";
import nodemailer from "nodemailer";
import { otpEmailTemplate } from "./email.templates";
import type { SendEmailInput } from "./email.types";

const transporter = nodemailer.createTransport({
    host: config.email.host,
    port: config.email.port,
    secure: config.email.secure,
    auth: {
        user: config.email.user,
        pass: config.email.password,
    },
});

const sendEmail = async ({
    to,
    subject,
    html,
    text,
}: SendEmailInput): Promise<void> => {
    try {
        const res = await transporter.sendMail({
            from: config.email?.from || `"No Reply" <${config.email.user}>`,
            to,
            subject,
            html,
            text,
        });
    } catch (error) {
        throw new AppError("Failed to send email", 500);
    }
};

const sendOtp = async (
    to: string,
    code: string,
    purpose: OtpPurpose,
): Promise<void> => {
    const template = otpEmailTemplate(code, purpose);

    await sendEmail({
        to,
        subject: template.subject,
        html: template.html,
        text: template.text,
    });
};

export const EmailProvider = {
    sendEmail,
    sendOtp,
};

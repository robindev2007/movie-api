import { config } from "@/config";
import { prisma } from "@/core/database";
import AppError from "@/core/errors/AppError";
import { OtpChannel } from "@/prisma/generated/enums";
import { emailQueue } from "@/providers/queue/queques";
import { OTP_MAX_ATTEMPTS } from "./otp.constants";
import {
    compareOtp,
    generateOtpCode,
    getOtpExpiryDate,
    hashOtp,
} from "./otp.utils";
import type { SendOtpInput, VerifyOtpInput } from "./otp.validation";

const isDev = config.server.isDev;

const sendOtp = async (payload: SendOtpInput) => {
    const { identifier, purpose, channel, userId, ipAddress, userAgent } =
        payload;

    return prisma.$transaction(async (tx) => {
        // Invalidate previous active OTPs
        await tx.oTP.updateMany({
            where: {
                identifier,
                purpose,
                channel,
                consumedAt: null,
            },
            data: {
                consumedAt: new Date(),
            },
        });

        const code = generateOtpCode();
        const codeHash = await hashOtp(code);

        const otp = await tx.oTP.create({
            data: {
                identifier,
                purpose,
                channel,
                codeHash,
                expiresAt: getOtpExpiryDate(),
                userId,
                ipAddress,
                userAgent,
            },
        });

        // Dispatch OTP via provider
        if (channel === OtpChannel.EMAIL) {
            emailQueue.add("send-otp", {
                type: "OTP",
                to: identifier,
                purpose,
                otpCode: code,
            });
        }

        return {
            id: otp.id,
            expiresAt: otp.expiresAt,
            ...(isDev && { code }),
        };
    });
};

const verifyOtp = async (payload: VerifyOtpInput) => {
    const { identifier, purpose, channel, code } = payload;

    return prisma.$transaction(async (tx) => {
        const otp = await tx.oTP.findFirst({
            where: {
                identifier,
                purpose,
                channel,
                consumedAt: null,
                expiresAt: {
                    gt: new Date(),
                },
            },
            orderBy: {
                createdAt: "desc",
            },
            select: {
                id: true,
                attempts: true,
                codeHash: true,
                identifier: true,
                purpose: true,
                user: {
                    select: {
                        email: true,
                        id: true,
                        role: true,
                    },
                },
            },
        });

        if (!otp) {
            throw new AppError("OTP not found or expired", 400);
        }

        if (otp.attempts >= OTP_MAX_ATTEMPTS) {
            throw new AppError("OTP attempts exceeded", 429);
        }

        const isValid = await compareOtp(code, otp.codeHash);

        if (!isValid) {
            await tx.oTP.update({
                where: { id: otp.id },
                data: {
                    attempts: { increment: 1 },
                },
            });

            throw new AppError("Invalid OTP", 400);
        }

        await tx.oTP.update({
            where: { id: otp.id },
            data: {
                consumedAt: new Date(),
            },
        });

        console.log({
            otp,
        });

        return {
            success: true,
            userId: otp.user?.id,
            identifier: otp.identifier,
            purpose: otp.purpose,
            user: otp.user,
        };
    });
};

const cleanupExpiredOtps = async () => {
    return prisma.oTP.deleteMany({
        where: {
            expiresAt: {
                lt: new Date(),
            },
        },
    });
};

export const OtpService = {
    sendOtp,
    verifyOtp,
    cleanupExpiredOtps,
};

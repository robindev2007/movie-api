import { simpleLogger } from "@/core/logger";
import { OtpPurpose } from "@/prisma/generated/enums";
import { Job, Worker } from "bullmq";
import { connection } from "../queue/bullmq";
import { EmailProvider } from "./email.provider";
import type { SendEmailInput } from "./email.types";

interface EmailJobData extends SendEmailInput {
  type: "GENERIC" | "OTP";
  otpCode?: string;
  purpose?: OtpPurpose;
}

/**
 * Main job processor for the Email Worker
 */
const processEmailJob = async (job: Job<EmailJobData>) => {
  const { type, to, subject, html, text, otpCode, purpose } = job.data;

  try {
    if (type === "OTP" && otpCode && purpose) {
      await EmailProvider.sendOtp(to, otpCode, purpose);
    } else {
      await EmailProvider.sendEmail({ to, subject, html, text });
    }

    simpleLogger.info(`[EmailWorker] Job ${job.id} processed for ${to}`);
  } catch (error) {
    simpleLogger.error(`[EmailWorker] Job ${job.id} failed: ${error}`);
    throw error; // Essential for BullMQ retries
  }
};

/**
 * Worker Instance
 */
const emailWorker = new Worker("email-queue", processEmailJob, {
  connection,
  concurrency: 5,
});

// Event Listeners
emailWorker.on("failed", (job, err) => {
  simpleLogger.error(
    `[EmailWorker] Critical failure for Job ${job?.id}: ${err.message}`,
  );
});

emailWorker.on("error", (err) => {
  simpleLogger.error(`[EmailWorker] Connection Error: ${err.message}`);
});

export default emailWorker;

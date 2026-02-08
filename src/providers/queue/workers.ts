import { logger } from "@/core/logger";
import emailWorker from "../email/email.worker";
// import petWorker from "../pet/pet.worker"; // Example for future workers

/**
 * Initialize all background workers.
 * This function can be called in server.ts to ensure all workers start.
 */
export const initWorkers = () => {
    const workers = [emailWorker];

    workers.forEach((worker) => {
        worker.on("ready", () => {
            logger.info(`🚀 Worker [${worker.name}] is ready and listening.`);
        });

        worker.on("failed", (job, err) => {
            logger.error(
                `❌ Worker [${worker.name}] Job ${job?.id} failed: ${err.message}`,
            );
        });

        worker.on("error", (err) => {
            logger.error(
                `⚠️ Worker [${worker.name}] connection error: ${err.message}`,
            );
        });
    });

    console.log("✅ All background workers initialized.");
};

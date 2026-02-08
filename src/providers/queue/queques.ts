import { Queue } from "bullmq";
import { connection } from "./bullmq";
import { QUEUE_NAMES } from "./queue.types";

export const emailQueue = new Queue(QUEUE_NAMES.SEND_EMAIL, {
    connection,
});

export const notificationQueue = new Queue(QUEUE_NAMES.NOTIFICATION, {
    connection,
});

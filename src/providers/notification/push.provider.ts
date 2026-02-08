import { config } from "@/config";
import { prisma } from "@/core/database";
import { logger, simpleLogger } from "@/core/logger";
import admin from "firebase-admin";

// --- Initialization Logic ---
let isFirebaseInitialized = false;

const initializeFirebase = () => {
  try {
    if (admin.apps.length > 0) {
      isFirebaseInitialized = true;
      return;
    }

    const { projectId, clientEmail, privateKey } = config.firebase;

    // Check for required config to prevent startup crash
    if (!projectId || !privateKey) {
      simpleLogger.error(
        "FCM_CONFIG_ERROR: Missing credentials. Push notifications disabled.",
      );
      return;
    }

    admin.initializeApp({
      credential: admin.credential.cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, "\n"),
      }),
    });

    isFirebaseInitialized = true;
    logger.info("Firebase Admin initialized successfully.");
  } catch (error) {
    logger.error(
      "FCM_INITIALIZATION_ERROR: Failed to initialize Firebase.",
      String(error),
    );
  }
};

initializeFirebase();

// --- Types ---
interface IPushPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

// --- Internal Helpers ---
const checkReady = (): boolean => {
  if (!isFirebaseInitialized) {
    logger.warn("PUSH_PROVIDER_SKIP: Firebase not initialized.");
    return false;
  }
  return true;
};

// Removes tokens that are no longer valid (e.g., app uninstalled)
const cleanupTokens = async (
  userId: string,
  tokens: string[],
  responses: admin.messaging.SendResponse[],
) => {
  const invalidTokens = tokens.filter((_, idx) => {
    const error = responses[idx]?.error;
    return (
      error?.code === "messaging/invalid-registration-token" ||
      error?.code === "messaging/registration-token-not-registered"
    );
  });

  if (invalidTokens.length > 0) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        fcmTokens: {
          set: tokens.filter((t) => !invalidTokens.includes(t)),
        },
      },
    });
    logger.info(`Cleaned up ${invalidTokens.length} tokens for user ${userId}`);
  }
};

// Send push to a single device token
const sendToToken = async (token: string, payload: IPushPayload) => {
  if (!checkReady()) return null;
  try {
    return await admin.messaging().send({
      token,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
      android: { priority: "high" },
      apns: { payload: { aps: { sound: "default" } } },
    });
  } catch (error) {
    logger.error("Push token error:", String(error));
    return null;
  }
};

// Send push to a specific topic
const sendToTopic = async (topic: string, payload: IPushPayload) => {
  if (!checkReady()) return null;
  try {
    return await admin.messaging().send({
      topic,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
    });
  } catch (error) {
    logger.error(`Push topic error (${topic}):`, String(error));
    return null;
  }
};

// Send push to all tokens belonging to a user ID
const sendToUser = async (userId: string, payload: IPushPayload) => {
  if (!checkReady()) return null;
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { fcmTokens: true },
    });

    if (!user?.fcmTokens?.length) return null;

    const tokens = user.fcmTokens;
    const response = await admin.messaging().sendEachForMulticast({
      tokens,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
    });

    if (response.failureCount > 0) {
      await cleanupTokens(userId, tokens, response.responses);
    }

    return response;
  } catch (error) {
    logger.error(`Push user error (${userId}):`, String(error));
    return null;
  }
};

// --- Provider Export ---
export const PushProvider = {
  sendToToken,
  sendToTopic,
  sendToUser,
};

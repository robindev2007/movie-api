import { config } from "@/config";
import AppError from "@/core/errors/AppError";
import { logger } from "@/core/logger";
import { HTTP_STATUS_CODES } from "@/shared/constants";
import { existsSync, mkdirSync } from "fs";
import fs from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const BASE_URL = config.server.baseUrl;

/**
 * Maps mimetypes to specific folder names for organized storage
 */
const getFolderByMime = (mimetype: string): string => {
  if (mimetype.startsWith("image/")) return "images";
  if (mimetype.startsWith("video/")) return "videos";
  if (mimetype.startsWith("audio/")) return "audios";
  if (/pdf|document|text|spreadsheet|msword/.test(mimetype)) return "documents";
  return "others";
};

/**
 * Ensures directory exists (Sync is okay here as it runs on boot/initialization)
 */
const ensureDir = (dirPath: string) => {
  if (!existsSync(dirPath)) {
    mkdirSync(dirPath, { recursive: true });
  }
};

// Initialize base directory
ensureDir(UPLOAD_DIR);

/**
 * Internal helper to process a single file upload
 */
const processUpload = async (file: Express.Multer.File): Promise<string> => {
  const folder = getFolderByMime(file.mimetype);
  const targetDir = path.join(UPLOAD_DIR, folder);

  ensureDir(targetDir);

  const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 12)}${path.extname(file.originalname)}`;
  const filePath = path.join(targetDir, uniqueName);

  // Use Buffer if using Multer MemoryStorage
  await fs.writeFile(filePath, file.buffer);

  return `${BASE_URL}/uploads/${folder}/${uniqueName}`;
};

/**
 * Storage Service for handling Local File I/O
 */
export const StorageProvider = {
  /**
   * Uploads one or multiple files to the local disk
   */
  async upload<T extends Express.Multer.File | Express.Multer.File[]>(
    input: T,
  ): Promise<T extends Express.Multer.File[] ? string[] : string> {
    try {
      if (Array.isArray(input)) {
        const uploadPromises = input.map((file) => processUpload(file));
        return (await Promise.all(uploadPromises)) as any;
      }
      return (await processUpload(input)) as any;
    } catch (error) {
      logger.error(`[STORAGE_ERROR]: ${error}`);
      throw new AppError(
        "File upload failed",
        HTTP_STATUS_CODES.INTERNAL_SERVER_ERROR,
      );
    }
  },

  /**
   * Deletes one or multiple files via URL or relative path
   */
  async delete(input: string | string[]): Promise<void> {
    const urls = Array.isArray(input) ? input : [input];

    const deletePromises = urls.map(async (url) => {
      try {
        const relativePath = url.split("/uploads/")[1];
        if (!relativePath) return;

        const fullPath = path.join(UPLOAD_DIR, relativePath);
        await fs.unlink(fullPath);
        logger.info(`[STORAGE]: Deleted ${relativePath}`);
      } catch (err) {
        logger.warn(`[STORAGE]: Delete failed or file missing for ${url}`);
      }
    });

    await Promise.all(deletePromises);
  },

  /**
   * Replaces an old file with a new one (Atomic operation-ish)
   */
  async replace(
    newFile: Express.Multer.File,
    oldUrl?: string | null,
  ): Promise<string> {
    if (oldUrl) await this.delete(oldUrl);
    return this.upload(newFile);
  },

  /**
   * Formats file data for Database persistence
   */
  formatMeta(url: string, file: Express.Multer.File) {
    return {
      url,
      name: file.originalname,
      mime: file.mimetype,
      size: file.size,
    };
  },
};

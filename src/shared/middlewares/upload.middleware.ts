import AppError from "@/core/errors/AppError";
import bytes from "bytes";
import type { NextFunction, Request, Response } from "express";
import multer, { type FileFilterCallback } from "multer";
import path from "path";
import { HTTP_STATUS_CODES } from "../constants";

// Helper to handle flexible size input
type SizeUnit =
  | "B"
  | "KB"
  | "MB"
  | "GB"
  | "TB"
  | "b"
  | "kb"
  | "mb"
  | "gb"
  | "tb";
type FileSizeString = `${number}${SizeUnit}` | `${number} ${SizeUnit}`;
type FileSize = number | FileSizeString;

const parseSize = (size: FileSize): number => {
  if (typeof size === "number") return size;
  const result = bytes.parse(size);
  if (result === null) {
    throw new Error(`Invalid size format: ${size}`);
  }
  return result;
};

const storage = multer.memoryStorage();

const createFileFilter = (allowedTypes: string[]) => {
  return (req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimetype = file.mimetype;

    if (
      allowedTypes.includes("*") ||
      allowedTypes.includes(ext) ||
      allowedTypes.includes(mimetype)
    ) {
      cb(null, true);
    } else {
      cb(
        new AppError(
          `Invalid file type. Allowed types: ${allowedTypes.join(", ")}`,
          HTTP_STATUS_CODES.BAD_REQUEST,
          { allowedTypes, receivedType: ext },
        ) as any, // Multer types sometimes clash with custom errors
      );
    }
  };
};

interface UploadOptions {
  allowedTypes?: string[];
  maxSize?: FileSize; // Support for "5MB" or 5242880
  required?: boolean;
}

export const FILE_TYPES = {
  IMAGES: [".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg"],
  DOCUMENTS: [".pdf", ".doc", ".docx", ".txt", ".csv", ".xlsx"],
  VIDEOS: [".mp4", ".avi", ".mov", ".wmv", ".flv"],
  AUDIO: [".mp3", ".wav", ".ogg", ".m4a"],
  ALL: ["*"],
};

/**
 * Enhanced Single Upload
 */
export const uploadSingle = (
  fieldName: string,
  options: UploadOptions = {},
) => {
  const {
    allowedTypes = FILE_TYPES.ALL,
    maxSize = "5MB",
    required = false,
  } = options;

  const numericMaxSize = parseSize(maxSize);

  const upload = multer({
    storage,
    limits: { fileSize: numericMaxSize },
    fileFilter: createFileFilter(allowedTypes),
  }).single(fieldName);

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, (err: any) => {
      // req.body is now populated by Multer
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return next(
            new AppError(
              `File too large. Max: ${bytes(numericMaxSize)}`,
              HTTP_STATUS_CODES.BAD_REQUEST,
            ),
          );
        }
        return next(
          new AppError(
            `Upload error: ${err.message}`,
            HTTP_STATUS_CODES.BAD_REQUEST,
          ),
        );
      }
      if (err) return next(err);

      if (required && !req.file) {
        return next(
          new AppError(
            `File '${fieldName}' is required`,
            HTTP_STATUS_CODES.BAD_REQUEST,
          ),
        );
      }
      next();
    });
  };
};

/**
 * Enhanced Multiple Upload (Same Field)
 */
export const uploadMultiple = (
  fieldName: string,
  maxCount: number,
  options: UploadOptions = {},
) => {
  const {
    allowedTypes = FILE_TYPES.ALL,
    maxSize = "5MB",
    required = false,
  } = options;
  const numericMaxSize = parseSize(maxSize);

  const upload = multer({
    storage,
    limits: { fileSize: numericMaxSize },
    fileFilter: createFileFilter(allowedTypes),
  }).array(fieldName, maxCount);

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, (err: any) => {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return next(
            new AppError(
              `Too many files. Max: ${maxCount}`,
              HTTP_STATUS_CODES.BAD_REQUEST,
            ),
          );
        }
        return next(new AppError(err.message, HTTP_STATUS_CODES.BAD_REQUEST));
      }
      if (err) return next(err);

      if (
        required &&
        (!req.files || (req.files as Express.Multer.File[]).length === 0)
      ) {
        return next(
          new AppError(
            `Field '${fieldName}' is required`,
            HTTP_STATUS_CODES.BAD_REQUEST,
          ),
        );
      }
      next();
    });
  };
};

/**
 * Enhanced Fields Upload (Different Names)
 */
export const uploadFields = (
  fields: Array<{ name: string; maxCount: number; required?: boolean }>,
  options: UploadOptions = {},
) => {
  const { allowedTypes = FILE_TYPES.ALL, maxSize = "5MB" } = options;
  const numericMaxSize = parseSize(maxSize);

  const upload = multer({
    storage,
    limits: { fileSize: numericMaxSize },
    fileFilter: createFileFilter(allowedTypes),
  }).fields(fields.map((f) => ({ name: f.name, maxCount: f.maxCount })));

  return (req: Request, res: Response, next: NextFunction) => {
    upload(req, res, (err: any) => {
      if (err) return next(err);

      const reqFiles = req.files as {
        [fieldname: string]: Express.Multer.File[];
      };
      for (const field of fields) {
        if (
          field.required &&
          (!reqFiles?.[field.name] || reqFiles[field.name]!.length === 0)
        ) {
          return next(
            new AppError(
              `File '${field.name}' is required`,
              HTTP_STATUS_CODES.BAD_REQUEST,
            ),
          );
        }
      }
      next();
    });
  };
};

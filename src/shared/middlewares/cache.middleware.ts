import { config } from "@/config";
import { CacheService } from "@/core/cache/cache";
import { logger } from "@/core/logger";
import type { NextFunction, Request, Response } from "express";
import type { CacheTag } from "../types/cache.types";
import { parseDuration, type TimeDuration } from "../utils/time.utils";

type DynamicTags = CacheTag[] | ((req: Request) => CacheTag[]);

export const cacheResponse = (
  tags: DynamicTags, // Changed from CacheTag[]
  duration: TimeDuration = "1h",
) => {
  const ttl = parseDuration(duration);

  return async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== "GET" || config.redis.useRedis) return next();

    // 1. Resolve tags dynamically
    const resolvedTags = typeof tags === "function" ? tags(req) : tags;

    // 2. IMPORTANT: Include userId in the cache key
    // Otherwise, User A and User B will hit the same cache entry!
    const userId = (req as any).user?.id;
    const key = userId
      ? `cache:${userId}:${req.originalUrl}`
      : `cache:${req.originalUrl}`;

    try {
      const cached = await CacheService.get(key);
      if (cached) {
        return res.status(200).json(cached);
      }

      const originalJson = res.json;
      res.json = (body): Response => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          // Use the resolvedTags here
          CacheService.set(key, body, resolvedTags, ttl).catch((err) =>
            logger.error("[CACHE SET ERROR]", err),
          );
        }
        return originalJson.call(res, body);
      };

      next();
    } catch (error) {
      next(error);
    }
  };
};

export const invalidateCache = (tags: CacheTag[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    res.on("finish", () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        CacheService.invalidateTags(tags).catch((err) =>
          logger.error("[CACHE INVALIDATION ERROR]", err),
        );
      }
    });
    next();
  };
};

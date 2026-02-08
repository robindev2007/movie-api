import { logger } from "../logger";
import { redis } from "./redis";

export const CacheService = {
  async get<T>(key: string): Promise<T | null> {
    const cached = await redis.get(key);
    return cached ? JSON.parse(cached) : null;
  },

  async set<T>(key: string, value: T, tags: string[] = [], ttl: number = 3600) {
    const pipeline = redis.pipeline();
    pipeline.setex(key, ttl, JSON.stringify(value));

    for (const tag of tags) {
      pipeline.sadd(`tag:${tag.toLowerCase()}`, key);
      pipeline.expire(`tag:${tag.toLowerCase()}`, ttl + 60);
    }
    await pipeline.exec();
  },

  async invalidateTags(tags: string[]) {
    const pipeline = redis.pipeline();
    for (const tag of tags) {
      const tagKey = `tag:${tag.toLowerCase()}`;
      const keys = await redis.smembers(tagKey);
      if (keys.length > 0) {
        pipeline.del(...keys);
        pipeline.del(tagKey);
      }
    }
    await pipeline.exec();
    logger.info(`[CACHE INVALIDATE] Tags purged: ${tags.join(", ")}`);
  },
};

import Redis from "ioredis";
import crypto from "node:crypto";

export interface RateLimitOptions {
  key: string;
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const memoryWindows = new Map<string, number[]>();
let redisClient: Redis | null | undefined;

function getRedisClient(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env.REDIS_URL;
  if (!url || process.env.NODE_ENV === "test") {
    redisClient = null;
    return null;
  }

  try {
    const client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      connectTimeout: 1000,
    });
    client.on("error", () => {
      // Fall back silently to in-memory sliding window if Redis is unavailable
    });
    redisClient = client;
    return client;
  } catch {
    redisClient = null;
    return null;
  }
}

function checkInMemory(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const windowStart = now - opts.windowMs;
  const timestamps = (memoryWindows.get(opts.key) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= opts.limit) {
    const oldest = timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + opts.windowMs - now);
    memoryWindows.set(opts.key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  timestamps.push(now);
  memoryWindows.set(opts.key, timestamps);

  return {
    allowed: true,
    remaining: Math.max(0, opts.limit - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export async function checkSlidingWindowLimit(
  opts: RateLimitOptions,
): Promise<RateLimitResult> {
  const client = getRedisClient();
  if (!client) {
    return checkInMemory(opts);
  }

  const now = Date.now();
  const windowStart = now - opts.windowMs;
  const member = `${now}-${crypto.randomUUID()}`;

  try {
    const tx = client.multi();
    tx.zremrangebyscore(opts.key, 0, windowStart);
    tx.zcard(opts.key);
    tx.zadd(opts.key, now, member);
    tx.pexpire(opts.key, opts.windowMs);

    const results = await tx.exec();
    const currentCount = Number(results?.[1]?.[1] ?? 0);

    if (currentCount >= opts.limit) {
      await client.zrem(opts.key, member);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(opts.windowMs / 1000),
      };
    }

    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - (currentCount + 1)),
      retryAfterSeconds: 0,
    };
  } catch {
    return checkInMemory(opts);
  }
}

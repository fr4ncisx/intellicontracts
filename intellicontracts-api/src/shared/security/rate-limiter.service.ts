import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import Redis from "ioredis";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
  resetTime: number;
}

@Injectable()
export class RateLimiterService implements OnModuleDestroy {
  private readonly logger = new Logger(RateLimiterService.name);
  private readonly hitLogs = new Map<string, number[]>();
  private readonly cleanupInterval: NodeJS.Timeout;
  private readonly redisClient: Redis | null = null;
  private isRedisConnected = false;

  constructor() {
    this.cleanupInterval = setInterval(() => {
      this.pruneStaleKeys(900_000);
    }, 60_000);
    this.cleanupInterval.unref?.();

    const redisUrl = process.env.REDIS_URL;

    if (redisUrl) {
      try {
        this.redisClient = new Redis(redisUrl, {
          maxRetriesPerRequest: 1,
          enableReadyCheck: true,
          lazyConnect: false,
          retryStrategy: (times: number) => {
            if (times > 3) {
              return null;
            }
            return Math.min(times * 300, 1500);
          },
        });

        this.redisClient.on("connect", () => {
          this.isRedisConnected = true;
          this.logger.log("Distributed Redis rate limiter connected successfully");
        });

        this.redisClient.on("error", (err: Error) => {
          this.isRedisConnected = false;
          this.logger.warn(`Redis rate limiter error (falling back to memory): ${err.message}`);
        });

        this.redisClient.on("close", () => {
          this.isRedisConnected = false;
        });
      } catch (err) {
        this.logger.warn(`Failed to initialize Redis rate limiter: ${String(err)}`);
        this.redisClient = null;
      }
    }
  }

  async onModuleDestroy(): Promise<void> {
    clearInterval(this.cleanupInterval);
    if (this.redisClient) {
      try {
        await this.redisClient.quit();
      } catch {
        this.redisClient.disconnect();
      }
    }
  }

  async consume(
    key: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitResult> {
    if (this.isRedisConnected && this.redisClient) {
      return this.consumeRedis(key, limit, windowMs);
    }
    return this.consumeMemory(key, limit, windowMs);
  }

  reset(key: string): void {
    this.hitLogs.delete(key);
    if (this.isRedisConnected && this.redisClient) {
      const redisKey = `ratelimit:${key}`;
      this.redisClient.del(redisKey).catch(() => {});
    }
  }

  private async consumeRedis(
    key: string,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitResult> {
    try {
      const now = Date.now();
      const windowStart = now - windowMs;
      const redisKey = `ratelimit:${key}`;

      const pipeline = this.redisClient!.pipeline();
      pipeline.zremrangebyscore(redisKey, 0, windowStart);
      pipeline.zcard(redisKey);
      pipeline.zrange(redisKey, "0", "0");

      const results = await pipeline.exec();
      const currentCount = (results?.[1]?.[1] as number) ?? 0;
      const oldestMembers = results?.[2]?.[1] as string[] | undefined;

      if (currentCount >= limit) {
        const oldestMember = oldestMembers?.[0];
        const oldestTs = oldestMember
          ? Number(oldestMember.split(":")[0])
          : now - windowMs;
        const resetTime = oldestTs + windowMs;
        const retryAfterSeconds = Math.max(
          1,
          Math.ceil((resetTime - now) / 1000),
        );

        return {
          allowed: false,
          limit,
          remaining: 0,
          retryAfterSeconds,
          resetTime,
        };
      }

      const addPipeline = this.redisClient!.pipeline();
      const memberId = `${now}:${Math.random().toString(36).slice(2, 8)}`;
      addPipeline.zadd(redisKey, now.toString(), memberId);
      addPipeline.pexpire(redisKey, windowMs);
      await addPipeline.exec();

      const remaining = Math.max(0, limit - (currentCount + 1));
      const resetTime = now + windowMs;

      return {
        allowed: true,
        limit,
        remaining,
        retryAfterSeconds: 0,
        resetTime,
      };
    } catch {
      return this.consumeMemory(key, limit, windowMs);
    }
  }

  private consumeMemory(
    key: string,
    limit: number,
    windowMs: number,
  ): RateLimitResult {
    if (this.hitLogs.size > 1500) {
      this.pruneStaleKeys(windowMs);
    }

    const now = Date.now();
    const windowStart = now - windowMs;

    const timestamps = (this.hitLogs.get(key) ?? []).filter(
      (ts) => ts > windowStart,
    );

    if (timestamps.length >= limit) {
      const oldestInWindow = timestamps[0];
      const resetTime = oldestInWindow + windowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((resetTime - now) / 1000),
      );

      return {
        allowed: false,
        limit,
        remaining: 0,
        retryAfterSeconds,
        resetTime,
      };
    }

    timestamps.push(now);
    this.hitLogs.set(key, timestamps);

    const resetTime = now + windowMs;
    const remaining = Math.max(0, limit - timestamps.length);

    return {
      allowed: true,
      limit,
      remaining,
      retryAfterSeconds: 0,
      resetTime,
    };
  }

  private pruneStaleKeys(maxAgeMs: number): void {
    const threshold = Date.now() - maxAgeMs;
    for (const [key, timestamps] of this.hitLogs.entries()) {
      const valid = timestamps.filter((ts) => ts > threshold);
      if (valid.length === 0) {
        this.hitLogs.delete(key);
      } else {
        this.hitLogs.set(key, valid);
      }
    }
  }
}

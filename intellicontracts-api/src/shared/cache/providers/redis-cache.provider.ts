import Redis from "ioredis";
import { Logger } from "@nestjs/common";
import type { ICacheProvider } from "../cache.interface";

export class RedisCacheProvider implements ICacheProvider {
  private readonly logger = new Logger(RedisCacheProvider.name);
  private readonly client: Redis;
  private connected = false;

  constructor(redisUrl: string) {
    this.client = new Redis(redisUrl, {
      maxRetriesPerRequest: 2,
      enableReadyCheck: true,
      retryStrategy: (times: number) => {
        if (times > 5) {
          return null;
        }
        return Math.min(times * 500, 2000);
      },
    });

    this.client.on("connect", () => {
      this.connected = true;
      this.logger.log("Redis cache client connected successfully");
    });

    this.client.on("error", (err: Error) => {
      this.connected = false;
      this.logger.warn(`Redis connection error: ${err.message}`);
    });

    this.client.on("close", () => {
      this.connected = false;
    });
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.connected) {
      return null;
    }
    try {
      const data = await this.client.get(key);
      if (!data) {
        return null;
      }
      return JSON.parse(data) as T;
    } catch {
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    if (!this.connected) {
      return;
    }
    try {
      const serialized = JSON.stringify(value);
      if (ttlSeconds > 0) {
        await this.client.set(key, serialized, "EX", ttlSeconds);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (err) {
      this.logger.warn(
        `Failed to set key ${key} in Redis: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async del(key: string): Promise<void> {
    if (!this.connected) {
      return;
    }
    try {
      await this.client.del(key);
    } catch (err) {
      this.logger.warn(
        `Failed to delete key ${key} in Redis: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async delPattern(pattern: string): Promise<void> {
    if (!this.connected) {
      return;
    }
    try {
      let cursor = "0";
      do {
        const [nextCursor, keys] = await this.client.scan(
          cursor,
          "MATCH",
          pattern,
          "COUNT",
          100,
        );
        cursor = nextCursor;
        if (keys.length > 0) {
          await this.client.del(...keys);
        }
      } while (cursor !== "0");
    } catch (err) {
      this.logger.warn(
        `Failed to delete keys by pattern ${pattern} in Redis: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  isHealthy(): boolean {
    return this.connected;
  }

  async destroy(): Promise<void> {
    try {
      await this.client.quit();
    } catch {
      this.client.disconnect();
    }
  }
}

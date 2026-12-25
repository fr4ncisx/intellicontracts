import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from "@nestjs/common";
import type { ICacheProvider } from "./cache.interface";
import { MemoryCacheProvider } from "./providers/memory-cache.provider";
import { RedisCacheProvider } from "./providers/redis-cache.provider";

@Injectable()
export class CacheService implements ICacheProvider, OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private provider!: ICacheProvider;
  private memoryFallback!: MemoryCacheProvider;

  onModuleInit(): void {
    this.memoryFallback = new MemoryCacheProvider();
    const redisUrl = process.env.REDIS_URL;

    if (redisUrl) {
      this.logger.log("Initializing distributed Redis cache provider");
      this.provider = new RedisCacheProvider(redisUrl);
    } else {
      this.logger.log("Initializing in-memory cache provider");
      this.provider = this.memoryFallback;
    }
  }

  async get<T>(key: string): Promise<T | null> {
    const value = await this.provider.get<T>(key);
    if (value !== null) {
      return value;
    }
    if (this.provider !== this.memoryFallback) {
      return this.memoryFallback.get<T>(key);
    }
    return null;
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    await this.provider.set(key, value, ttlSeconds);
    if (this.provider !== this.memoryFallback) {
      await this.memoryFallback.set(key, value, ttlSeconds);
    }
  }

  async del(key: string): Promise<void> {
    await this.provider.del(key);
    if (this.provider !== this.memoryFallback) {
      await this.memoryFallback.del(key);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    await this.provider.delPattern(pattern);
    if (this.provider !== this.memoryFallback) {
      await this.memoryFallback.delPattern(pattern);
    }
  }

  isHealthy(): boolean {
    return this.provider.isHealthy();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.provider instanceof RedisCacheProvider) {
      await this.provider.destroy();
    }
    this.memoryFallback.destroy();
  }
}

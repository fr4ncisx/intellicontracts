import type { ICacheProvider } from "../cache.interface";

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAt: number;
}

export class MemoryCacheProvider implements ICacheProvider {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly cleanupTimer: NodeJS.Timeout;

  constructor() {
    this.cleanupTimer = setInterval(() => {
      this.pruneExpired();
    }, 60_000);
    this.cleanupTimer.unref?.();
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.store.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async delPattern(pattern: string): Promise<void> {
    const regex = new RegExp(
      `^${pattern.replaceAll(".", "\\.").replaceAll("*", ".*")}$`,
    );
    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
      }
    }
  }

  isHealthy(): boolean {
    return true;
  }

  destroy(): void {
    clearInterval(this.cleanupTimer);
    this.store.clear();
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
      }
    }
  }
}

import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { CacheService } from "../../../../src/shared/cache/cache.service";

describe("CacheService", () => {
  let cache: CacheService;

  beforeEach(() => {
    cache = new CacheService();
    cache.onModuleInit();
  });

  afterEach(async () => {
    await cache.onModuleDestroy();
  });

  it("should store and retrieve values with type safety", async () => {
    interface SessionData {
      id: string;
      email: string;
    }

    const session: SessionData = { id: "user_123", email: "test@example.com" };
    await cache.set("session:user_123", session, 60);

    const retrieved = await cache.get<SessionData>("session:user_123");
    expect(retrieved).not.toBeNull();
    expect(retrieved?.id).toBe("user_123");
    expect(retrieved?.email).toBe("test@example.com");
  });

  it("should return null for non-existent or expired keys", async () => {
    const nonExistent = await cache.get("non_existent_key");
    expect(nonExistent).toBeNull();
  });

  it("should delete keys explicitly", async () => {
    await cache.set("temp:key", "value", 60);
    expect(await cache.get<string>("temp:key")).toBe("value");

    await cache.del("temp:key");
    expect(await cache.get("temp:key")).toBeNull();
  });

  it("should invalidate keys matching glob pattern", async () => {
    await cache.set("contract:101:meta", { title: "A" }, 60);
    await cache.set("contract:102:meta", { title: "B" }, 60);
    await cache.set("template:web", { name: "Web" }, 60);

    await cache.delPattern("contract:*");

    expect(await cache.get("contract:101:meta")).toBeNull();
    expect(await cache.get("contract:102:meta")).toBeNull();
    expect(await cache.get("template:web")).not.toBeNull();
  });

  it("should report healthy status", () => {
    expect(cache.isHealthy()).toBe(true);
  });
});

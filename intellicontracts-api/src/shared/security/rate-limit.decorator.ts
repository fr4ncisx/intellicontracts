import { SetMetadata, CustomDecorator } from "@nestjs/common";

export const RATE_LIMIT_KEY = "RATE_LIMIT_KEY";

export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
}

/**
 * Decorator to configure rate limiting per route handler.
 *
 * @param options.limit Maximum requests allowed within the window.
 * @param options.windowSeconds Duration of the sliding window in seconds.
 */
export const RateLimit = (options: RateLimitOptions): CustomDecorator<string> =>
  SetMetadata(RATE_LIMIT_KEY, options);

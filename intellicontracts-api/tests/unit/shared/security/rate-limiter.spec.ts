import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { RateLimiterService } from '../../../../src/shared/security/rate-limiter.service';
import { RateLimiterGuard } from '../../../../src/shared/security/rate-limiter.guard';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';

describe('RateLimiter Module', () => {
  let service: RateLimiterService;

  beforeEach(() => {
    service = new RateLimiterService();
  });

  afterEach(() => {
    service.onModuleDestroy();
  });

  describe('RateLimiterService (Sliding-Window Engine)', () => {
    it('should allow requests within limit and track remaining quota', async () => {
      const key = '192.168.1.10:unlock';
      const limit = 3;
      const windowMs = 5000;

      const res1 = await service.consume(key, limit, windowMs);
      expect(res1.allowed).toBe(true);
      expect(res1.remaining).toBe(2);
      expect(res1.retryAfterSeconds).toBe(0);

      const res2 = await service.consume(key, limit, windowMs);
      expect(res2.allowed).toBe(true);
      expect(res2.remaining).toBe(1);

      const res3 = await service.consume(key, limit, windowMs);
      expect(res3.allowed).toBe(true);
      expect(res3.remaining).toBe(0);
    });

    it('should reject requests exceeding limit and provide retryAfterSeconds', async () => {
      const key = '10.0.0.5:unlock';
      const limit = 2;
      const windowMs = 10_000;

      await service.consume(key, limit, windowMs);
      await service.consume(key, limit, windowMs);

      const blocked = await service.consume(key, limit, windowMs);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
      expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
      expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(10);
    });

    it('should isolate limits across different IP addresses', async () => {
      const ip1 = '1.1.1.1:unlock';
      const ip2 = '2.2.2.2:unlock';
      const limit = 1;
      const windowMs = 10_000;

      const res1 = await service.consume(ip1, limit, windowMs);
      expect(res1.allowed).toBe(true);

      const blocked1 = await service.consume(ip1, limit, windowMs);
      expect(blocked1.allowed).toBe(false);

      const res2 = await service.consume(ip2, limit, windowMs);
      expect(res2.allowed).toBe(true);
    });

    it('should reset limits when explicitly requested', async () => {
      const key = '172.16.0.1:unlock';
      await service.consume(key, 1, 10_000);
      const blocked = await service.consume(key, 1, 10_000);
      expect(blocked.allowed).toBe(false);

      service.reset(key);
      const afterReset = await service.consume(key, 1, 10_000);
      expect(afterReset.allowed).toBe(true);
    });
  });

  describe('RateLimiterGuard', () => {
    let guard: RateLimiterGuard;
    let reflector: Reflector;

    beforeEach(() => {
      reflector = new Reflector();
      guard = new RateLimiterGuard(reflector, service);
    });

    function createMockContext(ip: string, forwardedFor?: string) {
      const headers: Record<string, string> = {};
      if (forwardedFor) {
        headers['x-forwarded-for'] = forwardedFor;
      }

      const responseHeaders: Record<string, string> = {};

      const req: Partial<Request> = {
        ip,
        headers,
        path: '/public/contracts/test-id/unlock',
      };

      const res: Partial<Response> = {
        setHeader: (name: string, value: string) => {
          responseHeaders[name.toLowerCase()] = value;
          return res as Response;
        },
      };

      const context = {
        switchToHttp: () => ({
          getRequest: <T>() => req as unknown as T,
          getResponse: <T>() => res as unknown as T,
          getNext: <T>() => (() => {}) as unknown as T,
        }),
        getHandler: () => (() => {}) as unknown as (...args: unknown[]) => unknown,
        getClass: () => class TestController {} as unknown as new (...args: unknown[]) => unknown,
      } as unknown as ExecutionContext;

      return {
        context,
        responseHeaders,
      };

    }

    it('should set rate limit headers and allow execution within limits', async () => {
      const { context, responseHeaders } = createMockContext('192.168.1.1');

      const allowed = await guard.canActivate(context);
      expect(allowed).toBe(true);
      expect(responseHeaders['x-ratelimit-limit']).toBe('5');
      expect(responseHeaders['x-ratelimit-remaining']).toBe('4');
      expect(responseHeaders['x-ratelimit-reset']).toBeDefined();
    });

    it('should extract client IP correctly from x-forwarded-for header', async () => {
      const { context, responseHeaders } = createMockContext('127.0.0.1', '203.0.113.195, 70.41.3.18');

      const allowed = await guard.canActivate(context);
      expect(allowed).toBe(true);
      expect(responseHeaders['x-ratelimit-remaining']).toBe('4');
    });

    it('should throw HttpException with status 429 when rate limit is exceeded', async () => {
      const { context, responseHeaders } = createMockContext('198.51.100.22');

      for (let i = 0; i < 5; i++) {
        await guard.canActivate(context);
      }

      let caughtError: HttpException | null = null;
      try {
        await guard.canActivate(context);
      } catch (err) {
        if (err instanceof HttpException) {
          caughtError = err;
        }
      }

      expect(caughtError).not.toBeNull();
      expect(caughtError?.getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
      expect(responseHeaders['retry-after']).toBeDefined();
    });
  });
});

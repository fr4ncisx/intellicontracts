import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { Request, Response } from "express";
import { RateLimiterService, type RateLimitResult } from "./rate-limiter.service";
import { RATE_LIMIT_KEY, RateLimitOptions } from "./rate-limit.decorator";

@Injectable()
export class RateLimiterGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimiterService: RateLimiterService,
  ) {}

  canActivate(context: ExecutionContext): boolean | Promise<boolean> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    if (
      process.env.NODE_ENV !== "production" &&
      (request.headers["x-e2e-test"] === "true" ||
        process.env.RATE_LIMIT_DISABLED === "true")
    ) {
      return true;
    }

    const options =
      this.reflector.get<RateLimitOptions | undefined>(
        RATE_LIMIT_KEY,
        context.getHandler(),
      ) ??
      this.reflector.get<RateLimitOptions | undefined>(
        RATE_LIMIT_KEY,
        context.getClass(),
      ) ?? {
        limit: 5,
        windowSeconds: 900,
      };

    const clientIp = this.extractClientIp(request);
    const routeIdentifier = request.baseUrl
      ? `${request.baseUrl}${request.path}`
      : request.path;
    const rateLimitKey = `${clientIp}:${routeIdentifier}`;

    const windowMs = options.windowSeconds * 1000;
    const result = this.rateLimiterService.consume(
      rateLimitKey,
      options.limit,
      windowMs,
    );

    if (result instanceof Promise) {
      return result.then((res) => this.applyRateLimit(res, response, options));
    }

    return this.applyRateLimit(result, response, options);
  }

  private applyRateLimit(
    result: RateLimitResult,
    response: Response,
    options: RateLimitOptions,
  ): boolean {
    response.setHeader("X-RateLimit-Limit", result.limit.toString());
    response.setHeader("X-RateLimit-Remaining", result.remaining.toString());
    response.setHeader(
      "X-RateLimit-Reset",
      Math.ceil(result.resetTime / 1000).toString(),
    );

    if (!result.allowed) {
      response.setHeader("Retry-After", result.retryAfterSeconds.toString());
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: "Too Many Requests",
          message: `Rate limit exceeded. Maximum ${options.limit} attempts allowed per ${options.windowSeconds}s.`,
          retryAfter: result.retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private extractClientIp(req: Request): string {
    const forwarded = req.headers["x-forwarded-for"];
    if (typeof forwarded === "string") {
      return forwarded.split(",")[0].trim();
    }
    if (Array.isArray(forwarded) && forwarded.length > 0) {
      return forwarded[0].trim();
    }
    return req.ip ?? req.socket.remoteAddress ?? "127.0.0.1";
  }
}

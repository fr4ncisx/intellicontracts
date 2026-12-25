import { describe, it, expect, beforeEach } from "bun:test";
import { ExecutionContext, UnauthorizedException } from "@nestjs/common";
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from "../../../../src/modules/auth/presentation/guards/jwt-auth.guard";
import { JwtTokenService } from "../../../../src/modules/auth/infrastructure/jwt-token.service";

describe("JwtAuthGuard", () => {
  let guard: JwtAuthGuard;
  let jwtTokenService: JwtTokenService;

  const validPayload = {
    sub: "usr-guard-123",
    email: "guard@test.com",
    fullName: "Guard User",
  };

  beforeEach(() => {
    jwtTokenService = new JwtTokenService();
    guard = new JwtAuthGuard(jwtTokenService);
  });

  const createMockContext = (request: Partial<AuthenticatedRequest>): ExecutionContext => {
    return {
      switchToHttp: () => ({
        getRequest: () => request as AuthenticatedRequest,
      }),
    } as unknown as ExecutionContext;
  };

  it("should extract token from Bearer authorization header and attach user", () => {
    const token = jwtTokenService.generateToken(validPayload);
    const request: AuthenticatedRequest = {
      headers: { authorization: `Bearer ${token}` },
    };

    const result = guard.canActivate(createMockContext(request));

    expect(result).toBe(true);
    expect(request.user?.sub).toBe(validPayload.sub);
    expect(request.user?.email).toBe(validPayload.email);
  });

  it("should extract token from parsed request cookies", () => {
    const token = jwtTokenService.generateToken(validPayload);
    const request: AuthenticatedRequest = {
      headers: {},
      cookies: { auth_token: token },
    };

    const result = guard.canActivate(createMockContext(request));

    expect(result).toBe(true);
    expect(request.user?.sub).toBe(validPayload.sub);
  });

  it("should extract token from raw cookie header string", () => {
    const token = jwtTokenService.generateToken(validPayload);
    const request: AuthenticatedRequest = {
      headers: { cookie: `session_id=xyz; auth_token=${token}; theme=dark` },
    };

    const result = guard.canActivate(createMockContext(request));

    expect(result).toBe(true);
    expect(request.user?.sub).toBe(validPayload.sub);
  });

  it("should throw UnauthorizedException when no token is present", () => {
    const request: AuthenticatedRequest = {
      headers: {},
    };

    expect(() => guard.canActivate(createMockContext(request))).toThrow(
      UnauthorizedException,
    );
  });

  it("should throw UnauthorizedException when token verification fails", () => {
    const request: AuthenticatedRequest = {
      headers: { authorization: "Bearer invalid.token.payload" },
    };

    expect(() => guard.canActivate(createMockContext(request))).toThrow(
      UnauthorizedException,
    );
  });
});

import { describe, it, expect, beforeEach } from "bun:test";
import { ExecutionContext, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { UserRole } from "@prisma/client";
import { RolesGuard } from "../../../../src/shared/security/roles.guard";
import type { AuthenticatedRequest } from "../../../../src/modules/auth/presentation/guards/jwt-auth.guard";

describe("RolesGuard", () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const createMockContext = (
    userPayload?: AuthenticatedRequest["user"],
  ): ExecutionContext => {
    const request: AuthenticatedRequest = {
      headers: {},
      user: userPayload,
    };

    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as unknown as ExecutionContext;
  };

  it("should allow access when no roles are required on route", () => {
    reflector.getAllAndOverride = () => undefined;
    const context = createMockContext({
      sub: "u-1",
      email: "u1@test.com",
      fullName: "User One",
      role: UserRole.USER,
    });

    const result = guard.canActivate(context);
    expect(result).toBe(true);
  });

  it("should allow access when user has the exact required role", () => {
    reflector.getAllAndOverride = () => [UserRole.ADMIN];
    const context = createMockContext({
      sub: "admin-1",
      email: "admin@test.com",
      fullName: "Admin One",
      role: UserRole.ADMIN,
    });

    const result = guard.canActivate(context);
    expect(result).toBe(true);
  });

  it("should throw ForbiddenException when user is missing from request", () => {
    reflector.getAllAndOverride = () => [UserRole.ADMIN];
    const context = createMockContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("should throw ForbiddenException when user role does not match required role", () => {
    reflector.getAllAndOverride = () => [UserRole.ADMIN];
    const context = createMockContext({
      sub: "u-1",
      email: "user@test.com",
      fullName: "Regular User",
      role: UserRole.USER,
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("should allow access when user role is in the allowed list", () => {
    reflector.getAllAndOverride = () => [UserRole.USER, UserRole.ADMIN];
    const context = createMockContext({
      sub: "u-1",
      email: "user@test.com",
      fullName: "Regular User",
      role: UserRole.USER,
    });

    const result = guard.canActivate(context);
    expect(result).toBe(true);
  });
});

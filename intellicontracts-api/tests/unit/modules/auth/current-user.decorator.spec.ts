import { describe, it, expect } from "bun:test";
import { ExecutionContext } from "@nestjs/common";
import { ROUTE_ARGS_METADATA } from "@nestjs/common/constants";
import { CurrentUser } from "../../../../src/modules/auth/presentation/decorators/current-user.decorator";
import type { JwtUserPayload } from "../../../../src/modules/auth/infrastructure/jwt-token.service";
import type { AuthenticatedRequest } from "../../../../src/modules/auth/presentation/guards/jwt-auth.guard";

describe("CurrentUser Decorator", () => {
  class TestController {
    public testEndpoint(@CurrentUser() user?: JwtUserPayload): JwtUserPayload | undefined {
      return user;
    }
  }

  it("should extract user payload from HTTP request execution context", () => {
    const metadata = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      TestController,
      "testEndpoint",
    );

    expect(metadata).toBeDefined();
    const key = Object.keys(metadata)[0];
    const factory = metadata[key].factory;

    const mockUser: JwtUserPayload = {
      sub: "usr-current-123",
      email: "current@devvault.io",
      fullName: "Current Engineer",
    };

    const mockContext = {
      switchToHttp: () => ({
        getRequest: () =>
          ({
            user: mockUser,
          }) as AuthenticatedRequest,
      }),
    } as unknown as ExecutionContext;

    const extracted = factory(undefined, mockContext);
    expect(extracted).toEqual(mockUser);
  });
});

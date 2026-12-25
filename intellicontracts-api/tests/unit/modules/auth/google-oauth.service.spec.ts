import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { UnauthorizedException } from "@nestjs/common";
import { GoogleOAuthService } from "../../../../src/modules/auth/infrastructure/google-oauth.service";

describe("GoogleOAuthService", () => {
  let service: GoogleOAuthService;
  const originalEnv = { ...process.env };
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "mock-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "mock-google-client-secret";
    process.env.GOOGLE_CALLBACK_URL = "http://localhost:3001/api/v1/auth/google/callback";
    service = new GoogleOAuthService();
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    globalThis.fetch = originalFetch;
  });

  it("should generate valid Google authorization URL with query params", () => {
    const url = service.getAuthorizationUrl();

    expect(url).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    expect(url).toContain("client_id=mock-google-client-id");
    expect(url).toContain("scope=openid+email+profile");
  });

  it("should throw UnauthorizedException if client credentials are not configured", () => {
    delete process.env.GOOGLE_CLIENT_ID;
    const unconfigured = new GoogleOAuthService();

    expect(() => unconfigured.getAuthorizationUrl()).toThrow(
      UnauthorizedException,
    );
  });

  it("should exchange code for user and return profile on success", async () => {
    globalThis.fetch = (async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "google-access-token-xyz" }),
          { status: 200 },
        );
      }
      if (urlStr.includes("googleapis.com/oauth2/v3/userinfo")) {
        return new Response(
          JSON.stringify({
            sub: "google-sub-999",
            email: "engineer@domain.com",
            name: "Dev Architect",
          }),
          { status: 200 },
        );
      }
      return new Response("Not Found", { status: 404 });
    }) as unknown as typeof fetch;

    const user = await service.exchangeCodeForUser("valid-auth-code");

    expect(user.id).toBe("google-sub-999");
    expect(user.email).toBe("engineer@domain.com");
    expect(user.fullName).toBe("Dev Architect");
  });

  it("should throw UnauthorizedException if token exchange HTTP request fails", async () => {
    globalThis.fetch = (async () => {
      return new Response("Unauthorized", { status: 401 });
    }) as unknown as typeof fetch;

    await expect(service.exchangeCodeForUser("bad-code")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("should throw UnauthorizedException if profile contains no email", async () => {
    globalThis.fetch = (async (url: string | URL | Request) => {
      const urlStr = url.toString();
      if (urlStr.includes("oauth2.googleapis.com/token")) {
        return new Response(
          JSON.stringify({ access_token: "google-access-token-xyz" }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({ sub: "google-sub-123" }),
        { status: 200 },
      );
    }) as unknown as typeof fetch;

    await expect(service.exchangeCodeForUser("code-no-email")).rejects.toThrow(
      UnauthorizedException,
    );
  });
});

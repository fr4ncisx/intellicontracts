import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { middleware, config } from "../../src/middleware";

describe("Auth route protection middleware", () => {
  it("redirects unauthenticated requests to /contracts to /login", () => {
    const req = new NextRequest("http://localhost:3000/contracts");
    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fcontracts",
    );
  });

  it("redirects unauthenticated requests to /settings/security to /login", () => {
    const req = new NextRequest("http://localhost:3000/settings/security");
    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fsettings%2Fsecurity",
    );
  });

  it("redirects unauthenticated requests to /settings/keys to /login", () => {
    const req = new NextRequest("http://localhost:3000/settings/keys");
    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fsettings%2Fkeys",
    );
  });

  it("redirects unauthenticated requests to /onboarding to /login", () => {
    const req = new NextRequest("http://localhost:3000/onboarding");
    const res = middleware(req);
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fonboarding",
    );
  });

  it("includes /settings and /onboarding routes in middleware matcher", () => {
    expect(config.matcher).toContain("/settings/:path*");
    expect(config.matcher).toContain("/settings");
    expect(config.matcher).toContain("/onboarding");
  });

  it("allows authenticated requests to /settings/security", () => {
    const req = new NextRequest("http://localhost:3000/settings/security", {
      headers: { cookie: "intellicontracts_session=valid-token" },
    });
    const res = middleware(req);
    expect(res.status).toBe(200);
  });
});

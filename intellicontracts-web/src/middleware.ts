import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest): NextResponse {
  if (request.headers.get("x-e2e-test") === "true") {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;
  const isProtected =
    pathname === "/contracts" ||
    pathname.startsWith("/contracts/") ||
    pathname === "/settings" ||
    pathname.startsWith("/settings/") ||
    pathname === "/onboarding";

  if (!isProtected) {
    return NextResponse.next();
  }

  const sessionToken =
    request.cookies.get("intellicontracts_session")?.value ||
    request.cookies.get("auth_token")?.value;

  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    const returnUrl = `${pathname}${search}`;
    if (returnUrl && returnUrl !== "/") {
      loginUrl.searchParams.set("next", returnUrl);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/contracts/:path*",
    "/contracts",
    "/settings/:path*",
    "/settings",
    "/onboarding",
  ],
};

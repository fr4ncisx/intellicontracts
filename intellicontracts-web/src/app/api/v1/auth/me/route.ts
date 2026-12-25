import { NextRequest, NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();
const SESSION_COOKIE_NAME = "intellicontracts_session";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.cookies.get("auth_token")?.value;

  if (!token) {
    return NextResponse.json(
      { message: "Unauthorized", user: null, isAuthenticated: false },
      { status: 401 },
    );
  }

  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/me`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) {
      const response = NextResponse.json(
        { message: "Session expired", user: null, isAuthenticated: false },
        { status: 401 },
      );
      response.cookies.set(SESSION_COOKIE_NAME, "", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return response;
    }

    const user: unknown = await res.json();
    return NextResponse.json({ user, isAuthenticated: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to verify session";
    return NextResponse.json({ message: msg }, { status: 500 });
  }
}

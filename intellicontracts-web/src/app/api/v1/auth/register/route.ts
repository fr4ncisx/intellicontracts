import { NextRequest, NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();
const SESSION_COOKIE_NAME = "intellicontracts_session";

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body: unknown = await req.json();
    const res = await fetch(`${API_BASE}/api/v1/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data: unknown = await res.json().catch(() => ({}));
    const typedData = (data ?? {}) as {
      readonly message?: string;
      readonly accessToken?: string;
      readonly user?: unknown;
    };

    if (!res.ok) {
      return NextResponse.json(
        { message: typedData.message || "Registration failed" },
        { status: res.status },
      );
    }

    const { accessToken, user } = typedData;
    const response = NextResponse.json({
      accessToken: "",
      user,
      success: true,
    });

    if (accessToken) {
      response.cookies.set(SESSION_COOKIE_NAME, accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
      });
    }

    return response;
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Registration gateway error";
    return NextResponse.json({ message: msg }, { status: 500 });
  }
}

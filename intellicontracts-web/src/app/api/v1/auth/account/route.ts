import { NextRequest, NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();
const SESSION_COOKIE_NAME = "intellicontracts_session";

export async function DELETE(req: NextRequest): Promise<NextResponse> {
  try {
    const token =
      req.cookies.get(SESSION_COOKIE_NAME)?.value ||
      req.cookies.get("auth_token")?.value;

    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const upstreamRes = await fetch(`${API_BASE}/api/v1/auth/account`, {
      method: "DELETE",
      headers,
    });

    const data: unknown = await upstreamRes.json().catch(() => ({}));
    const typedData = (data ?? {}) as { readonly message?: string };

    if (!upstreamRes.ok) {
      return NextResponse.json(
        { message: typedData.message || "Failed to deactivate account" },
        { status: upstreamRes.status },
      );
    }

    const response = NextResponse.json({
      message: typedData.message || "Account successfully deactivated",
      success: true,
    });

    response.cookies.set(SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });

    return response;
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Account deletion gateway error";
    return NextResponse.json({ message: msg }, { status: 500 });
  }
}

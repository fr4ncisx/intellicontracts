import { NextRequest, NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();
const SESSION_COOKIE_NAME = "intellicontracts_session";

export async function PATCH(req: NextRequest): Promise<NextResponse> {
  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.cookies.get("auth_token")?.value;

  if (!token) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const body: unknown = await req.json();
    const upstreamRes = await fetch(`${API_BASE}/api/v1/auth/profile`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    const data: unknown = await upstreamRes.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstreamRes.status });
  } catch (err: unknown) {
    const msg =
      err instanceof Error ? err.message : "Profile update gateway error";
    return NextResponse.json({ message: msg }, { status: 500 });
  }
}

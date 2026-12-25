import { NextRequest, NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();
const SESSION_COOKIE_NAME = "intellicontracts_session";

async function handleProxy(
  req: NextRequest,
  context: { readonly params: Promise<{ readonly path: string[] }> },
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetPath = path.join("/");
  const searchParams = req.nextUrl.search;
  const upstreamUrl = `${API_BASE}/api/v1/${targetPath}${searchParams}`;

  const token =
    req.cookies.get(SESSION_COOKIE_NAME)?.value ||
    req.cookies.get("auth_token")?.value;
  const headers = new Headers();

  const contentType = req.headers.get("content-type");
  if (contentType) {
    headers.set("content-type", contentType);
  }

  if (token) {
    headers.set("authorization", `Bearer ${token}`);
  }

  const reqInit: RequestInit = {
    method: req.method,
    headers,
    cache: "no-store",
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    reqInit.body = await req.text();
  }

  try {
    const upstreamRes = await fetch(upstreamUrl, reqInit);
    const body = await upstreamRes.arrayBuffer();

    const responseHeaders = new Headers();
    const upstreamContentType = upstreamRes.headers.get("content-type");
    if (upstreamContentType) {
      responseHeaders.set("content-type", upstreamContentType);
    }

    const retryAfter = upstreamRes.headers.get("retry-after");
    if (retryAfter) {
      responseHeaders.set("retry-after", retryAfter);
    }

    const setCookies = upstreamRes.headers.getSetCookie?.() ?? [];
    for (const cookie of setCookies) {
      responseHeaders.append("set-cookie", cookie);
    }

    return new NextResponse(body, {
      status: upstreamRes.status,
      headers: responseHeaders,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Proxy gateway error";
    return NextResponse.json(
      { code: "SERVICE_UNAVAILABLE", message: msg },
      { status: 502 },
    );
  }
}

export const GET = handleProxy;
export const POST = handleProxy;
export const PUT = handleProxy;
export const PATCH = handleProxy;
export const DELETE = handleProxy;

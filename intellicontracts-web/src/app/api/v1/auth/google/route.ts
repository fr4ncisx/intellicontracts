import { NextResponse } from "next/server";
import { getInternalApiUrl } from "@/shared/config/env";

const API_BASE = getInternalApiUrl();

export async function GET(): Promise<NextResponse> {
  return NextResponse.redirect(`${API_BASE}/api/v1/auth/google`, 307);
}

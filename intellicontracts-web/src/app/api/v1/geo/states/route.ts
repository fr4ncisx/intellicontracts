import { NextRequest, NextResponse } from "next/server";
import { State } from "country-state-city";

export interface StateGeoItem {
  readonly name: string;
  readonly isoCode: string;
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  const country = req.nextUrl.searchParams.get("country");
  if (!country) {
    return NextResponse.json([]);
  }

  const states = State.getStatesOfCountry(country.toUpperCase());
  const mapped: StateGeoItem[] = states
    .map((s) => ({
      name: s.name,
      isoCode: s.isoCode,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json(mapped, {
    headers: {
      "Cache-Control":
        "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

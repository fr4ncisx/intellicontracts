import { NextRequest, NextResponse } from "next/server";
import { City } from "country-state-city";

export async function GET(req: NextRequest): Promise<NextResponse> {
  const country = req.nextUrl.searchParams.get("country");
  const state = req.nextUrl.searchParams.get("state");

  if (!country || !state) {
    return NextResponse.json([]);
  }

  const cities = City.getCitiesOfState(country.toUpperCase(), state);
  const uniqueNames = Array.from(new Set(cities.map((c) => c.name))).sort(
    (a, b) => a.localeCompare(b),
  );

  return NextResponse.json(uniqueNames, {
    headers: {
      "Cache-Control":
        "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

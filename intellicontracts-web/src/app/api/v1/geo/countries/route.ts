import { NextResponse } from "next/server";
import { Country } from "country-state-city";

const EXCLUDED_COUNTRY_CODES = new Set([
  "AQ",
  "BV",
  "IO",
  "CX",
  "CC",
  "TF",
  "HM",
  "NF",
  "PN",
  "GS",
  "SJ",
  "UM",
  "AX",
  "BL",
  "MF",
  "PM",
  "WF",
  "FK",
  "SH",
  "TK",
  "NU",
]);

export interface CountryGeoItem {
  readonly name: string;
  readonly isoCode: string;
  readonly flag: string;
  readonly phonecode: string;
}

export async function GET(): Promise<NextResponse> {
  const allCountries = Country.getAllCountries();

  const filtered: CountryGeoItem[] = allCountries
    .filter((c) => !EXCLUDED_COUNTRY_CODES.has(c.isoCode))
    .map((c) => ({
      name: c.name,
      isoCode: c.isoCode,
      flag: c.flag,
      phonecode: c.phonecode.startsWith("+") ? c.phonecode : `+${c.phonecode}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return NextResponse.json(filtered, {
    headers: {
      "Cache-Control":
        "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import {
  buildCountrySummary,
  type CountryApiResponse,
  type CountryDetail,
} from "@/lib/countryDetail";

const CACHE_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, { data: CountryDetail; at: number }>();

type RestCountry = {
  name?: { common?: string; official?: string };
  capital?: string[];
  region?: string;
  subregion?: string;
  population?: number;
  area?: number;
  languages?: Record<string, string>;
  flag?: string;
};

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  if (!code || code.length < 2 || code === "-99") {
    return NextResponse.json(
      { error: "Invalid country code" } satisfies CountryApiResponse,
      { status: 400 },
    );
  }

  const cached = cache.get(code);
  if (cached && Date.now() - cached.at < CACHE_MS) {
    return NextResponse.json(cached.data);
  }

  try {
    const res = await fetch(
      `https://restcountries.com/v3.1/alpha/${encodeURIComponent(code)}?fields=name,capital,region,subregion,population,area,languages,flag`,
      { next: { revalidate: 0 } },
    );

    if (!res.ok) {
      return NextResponse.json(
        { error: `Country data unavailable (${res.status})` } satisfies CountryApiResponse,
        { status: 502 },
      );
    }

    const json = (await res.json()) as RestCountry | RestCountry[];
    const country = Array.isArray(json) ? json[0] : json;

    if (!country?.name?.common) {
      return NextResponse.json(
        { error: "Country not found" } satisfies CountryApiResponse,
        { status: 404 },
      );
    }

    const languages = country.languages
      ? Object.values(country.languages)
      : [];

    const base = {
      name: country.name.common,
      officialName: country.name.official ?? country.name.common,
      capital: country.capital?.[0] ?? null,
      region: country.region ?? null,
      subregion: country.subregion ?? null,
      population: country.population ?? null,
      areaKm2: country.area ?? null,
      languages,
      flagEmoji: country.flag ?? null,
    };

    const detail: CountryDetail = {
      ...base,
      summary: buildCountrySummary(base),
    };

    cache.set(code, { data: detail, at: Date.now() });
    return NextResponse.json(detail);
  } catch {
    return NextResponse.json(
      { error: "Failed to load country profile" } satisfies CountryApiResponse,
      { status: 500 },
    );
  }
}

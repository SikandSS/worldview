import { NextRequest, NextResponse } from "next/server";
import { CONFLICT_META_BY_ID } from "@/data/conflictMeta";
import type { ConflictNewsItem, ConflictNewsResponse } from "@/lib/conflicts";

export const dynamic = "force-dynamic";

const CACHE_MS = 30 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; items: ConflictNewsItem[] }>();

function slugFromQuery(
  conflictId: string | null,
  country: string | null,
): string | null {
  if (conflictId) {
    const meta = CONFLICT_META_BY_ID[conflictId];
    if (meta?.acledCountry) {
      return meta.acledCountry.toLowerCase().replace(/\s+/g, "-");
    }
  }
  if (country) {
    return country.toLowerCase().replace(/\s+/g, "-");
  }
  return null;
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const conflictId = searchParams.get("conflictId");
  const country = searchParams.get("country");
  const slug = slugFromQuery(conflictId, country);

  if (!slug) {
    return NextResponse.json(
      { count: 0, items: [], error: "conflictId or country required" },
      { status: 400 },
    );
  }

  const cached = cache.get(slug);
  if (cached && cached.expiresAt > Date.now()) {
    const body: ConflictNewsResponse = { count: cached.items.length, items: cached.items };
    return NextResponse.json(body);
  }

  try {
    const url = new URL("https://api.reliefweb.int/v1/reports");
    url.searchParams.set("appname", "worldview");
    url.searchParams.set("limit", "5");
    url.searchParams.set(
      "fields",
      "title,url,date,source.name",
    );
    url.searchParams.set("filter[field]", "country.slug");
    url.searchParams.set("filter[value]", slug);

    const res = await fetch(url.toString(), {
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      return NextResponse.json({
        count: 0,
        items: [],
        error: `ReliefWeb error (${res.status})`,
      } satisfies ConflictNewsResponse);
    }

    const json = (await res.json()) as {
      data?: Array<{
        fields?: {
          title?: string;
          url?: string;
          date?: { created?: string };
          source?: Array<{ name?: string }>;
        };
      }>;
    };

    const items: ConflictNewsItem[] = (json.data ?? []).map((row) => ({
      title: row.fields?.title ?? "Report",
      url: row.fields?.url ?? "#",
      date: row.fields?.date?.created?.slice(0, 10) ?? null,
      source: row.fields?.source?.[0]?.name ?? "ReliefWeb",
    }));

    cache.set(slug, { expiresAt: Date.now() + CACHE_MS, items });

    return NextResponse.json({ count: items.length, items } satisfies ConflictNewsResponse);
  } catch {
    return NextResponse.json({
      count: 0,
      items: [],
      error: "Failed to fetch news",
    } satisfies ConflictNewsResponse);
  }
}

import { NextRequest, NextResponse } from "next/server";
import { CONFLICT_META_BY_ID } from "@/data/conflictMeta";
import { fetchAcledEvents } from "@/server/acledClient";
import type { AcledApiResponse } from "@/lib/conflicts";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const global = searchParams.get("global") === "true";
  const conflictId = searchParams.get("conflictId");
  const days = Number(searchParams.get("days") ?? (global ? "14" : "30"));

  let country: string | undefined;
  if (!global) {
    if (conflictId) {
      country = CONFLICT_META_BY_ID[conflictId]?.acledCountry;
    }
    country = country ?? searchParams.get("country") ?? undefined;
    if (!country) {
      return NextResponse.json(
        { time: Date.now(), count: 0, events: [], error: "country or conflictId required" },
        { status: 400 },
      );
    }
  }

  const { events, error } = await fetchAcledEvents({
    country,
    days: Number.isFinite(days) ? days : 30,
    global,
  });

  const body: AcledApiResponse = {
    time: Date.now(),
    count: events.length,
    events,
    ...(error ? { error } : {}),
  };

  return NextResponse.json(body);
}

import { NextResponse } from "next/server";
import type { VesselsApiResponse } from "@/lib/aisstream";
import {
  ensureAisStreamRunning,
  getAisStreamSnapshot,
  touchAisStreamClient,
} from "@/server/aisStreamManager";

export const dynamic = "force-dynamic";

export async function GET() {
  touchAisStreamClient();
  await ensureAisStreamRunning();

  const { vessels, connected, error } = getAisStreamSnapshot();

  const payload: VesselsApiResponse = {
    time: Math.floor(Date.now() / 1000),
    count: vessels.length,
    vessels,
    connected,
    error: error ?? undefined,
  };

  if (error && vessels.length === 0) {
    return NextResponse.json(payload, { status: 502 });
  }

  return NextResponse.json(payload);
}

import { NextRequest, NextResponse } from "next/server";
import type { SatellitesApiResponse } from "@/lib/satellites";
import {
  ensureSatelliteCatalog,
  getOrbitTrack,
  getSatellitePositions,
} from "@/server/satelliteCatalog";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await ensureSatelliteCatalog();

  const orbitParam = request.nextUrl.searchParams.get("orbit");
  const orbitNoradId = orbitParam ? parseInt(orbitParam, 10) : null;

  const { satellites, tleUpdatedAt, error } = getSatellitePositions();

  const payload: SatellitesApiResponse = {
    time: Math.floor(Date.now() / 1000),
    count: satellites.length,
    satellites,
    tleUpdatedAt,
    error: error ?? undefined,
  };

  if (orbitNoradId != null && Number.isFinite(orbitNoradId)) {
    const orbit = getOrbitTrack(orbitNoradId);
    if (orbit) {
      payload.orbit = orbit;
      payload.orbitNoradId = orbitNoradId;
    }
  }

  if (error && satellites.length === 0) {
    return NextResponse.json(payload, { status: 502 });
  }

  return NextResponse.json(payload);
}

import * as satellite from "satellite.js";
import type { OrbitPoint, SatelliteState } from "@/lib/satellites";
import { SATELLITE_TLE_CACHE_MS } from "@/lib/pollIntervals";

const CELESTRAK_GROUPS = [
  { group: "station" as const, url: "https://celestrak.org/NORAD/elements/gp.php?GROUP=stations&FORMAT=tle" },
  { group: "visual" as const, url: "https://celestrak.org/NORAD/elements/gp.php?GROUP=visual&FORMAT=tle" },
];

const ORBIT_SAMPLES = 120;

type CatalogEntry = {
  noradId: number;
  name: string;
  group: "station" | "visual";
  satrec: satellite.SatRec;
};

type CatalogState = {
  entries: Map<number, CatalogEntry>;
  tleFetchedAt: number;
  fetching: Promise<void> | null;
  error: string | null;
};

const globalStore = globalThis as typeof globalThis & {
  __satelliteCatalog?: CatalogState;
};

function getState(): CatalogState {
  if (!globalStore.__satelliteCatalog) {
    globalStore.__satelliteCatalog = {
      entries: new Map(),
      tleFetchedAt: 0,
      fetching: null,
      error: null,
    };
  }
  return globalStore.__satelliteCatalog;
}

function parseTleText(raw: string): { name: string; line1: string; line2: string }[] {
  const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out: { name: string; line1: string; line2: string }[] = [];

  for (let i = 0; i < lines.length; ) {
    if (lines[i].startsWith("1 ") && i + 1 < lines.length && lines[i + 1].startsWith("2 ")) {
      out.push({ name: "UNKNOWN", line1: lines[i], line2: lines[i + 1] });
      i += 2;
      continue;
    }
    if (
      i + 2 < lines.length &&
      lines[i + 1].startsWith("1 ") &&
      lines[i + 2].startsWith("2 ")
    ) {
      out.push({ name: lines[i], line1: lines[i + 1], line2: lines[i + 2] });
      i += 3;
      continue;
    }
    i += 1;
  }

  return out;
}

function noradFromLine1(line1: string): number | null {
  const id = parseInt(line1.slice(2, 7).trim(), 10);
  return Number.isFinite(id) ? id : null;
}

function propagateAt(
  satrec: satellite.SatRec,
  date: Date,
): { latitude: number; longitude: number; altitudeKm: number } | null {
  const result = satellite.propagate(satrec, date);
  if (!result?.position) {
    return null;
  }

  const gmst = satellite.gstime(date);
  const pos = satellite.eciToGeodetic(result.position, gmst);

  return {
    latitude: satellite.degreesLat(pos.latitude),
    longitude: satellite.degreesLong(pos.longitude),
    altitudeKm: pos.height,
  };
}

async function fetchGroup(
  group: "station" | "visual",
  url: string,
): Promise<{ entries: CatalogEntry[]; error?: string }> {
  const res = await fetch(url, { next: { revalidate: 0 } });
  if (!res.ok) {
    return { entries: [], error: `CelesTrak ${group} returned ${res.status}` };
  }

  const text = await res.text();
  const parsed = parseTleText(text);
  const entries: CatalogEntry[] = [];

  for (const { name, line1, line2 } of parsed) {
    const noradId = noradFromLine1(line1);
    if (noradId == null) {
      continue;
    }

    try {
      const satrec = satellite.twoline2satrec(line1, line2);
      entries.push({
        noradId,
        name: name.trim() || `NORAD ${noradId}`,
        group,
        satrec,
      });
    } catch {
      // skip invalid TLE
    }
  }

  return { entries };
}

async function refreshCatalog(): Promise<void> {
  const state = getState();
  const merged = new Map<number, CatalogEntry>();
  const errors: string[] = [];

  for (const { group, url } of CELESTRAK_GROUPS) {
    const { entries, error } = await fetchGroup(group, url);
    if (error) {
      errors.push(error);
    }
    for (const entry of entries) {
      const existing = merged.get(entry.noradId);
      if (!existing || entry.group === "station") {
        merged.set(entry.noradId, entry);
      }
    }
  }

  if (merged.size === 0) {
    state.error =
      errors.join("; ") || "No satellite elements received from CelesTrak";
    return;
  }

  state.entries = merged;
  state.tleFetchedAt = Date.now();
  state.error = errors.length > 0 ? errors.join("; ") : null;
}

export async function ensureSatelliteCatalog(): Promise<void> {
  const state = getState();
  const stale = Date.now() - state.tleFetchedAt > SATELLITE_TLE_CACHE_MS;

  if (state.entries.size > 0 && !stale) {
    return;
  }

  if (state.fetching) {
    await state.fetching;
    return;
  }

  state.fetching = refreshCatalog().finally(() => {
    state.fetching = null;
  });

  await state.fetching;
}

export function getSatellitePositions(at = new Date()): {
  satellites: SatelliteState[];
  tleUpdatedAt: number | null;
  error: string | null;
} {
  const state = getState();
  const satellites: SatelliteState[] = [];

  for (const entry of state.entries.values()) {
    const pos = propagateAt(entry.satrec, at);
    if (!pos) {
      continue;
    }

    satellites.push({
      noradId: entry.noradId,
      name: entry.name,
      group: entry.group,
      ...pos,
    });
  }

  satellites.sort((a, b) => {
    if (a.group !== b.group) {
      return a.group === "station" ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });

  return {
    satellites,
    tleUpdatedAt: state.tleFetchedAt || null,
    error: state.error,
  };
}

export function getOrbitTrack(noradId: number, at = new Date()): OrbitPoint[] | null {
  const entry = getState().entries.get(noradId);
  if (!entry) {
    return null;
  }

  const periodMin = (2 * Math.PI) / entry.satrec.no;
  const points: OrbitPoint[] = [];

  for (let i = 0; i <= ORBIT_SAMPLES; i++) {
    const t = new Date(at.getTime() + (i / ORBIT_SAMPLES) * periodMin * 60 * 1000);
    const pos = propagateAt(entry.satrec, t);
    if (pos) {
      points.push(pos);
    }
  }

  return points.length > 1 ? points : null;
}

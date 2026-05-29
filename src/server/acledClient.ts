import { CONFLICT_META_BY_ID } from "@/data/conflictMeta";
import { ONGOING_CONFLICTS } from "@/data/ongoingConflicts";
import type { ConflictEvent } from "@/lib/conflicts";

const TOKEN_URL = "https://acleddata.com/oauth/token";
const READ_URL = "https://acleddata.com/api/acled/read";
const TOKEN_CACHE_MS = 50 * 60 * 1000;
const RESPONSE_CACHE_MS = 2 * 60 * 60 * 1000;

type TokenCache = { token: string; expiresAt: number };
type ResponseCache = { expiresAt: number; events: ConflictEvent[] };

let tokenCache: TokenCache | null = null;
const responseCache = new Map<string, ResponseCache>();

function cacheKey(params: Record<string, string>): string {
  return Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
}

async function getAccessToken(): Promise<string | null> {
  const email = process.env.ACLED_EMAIL?.trim();
  const password = process.env.ACLED_PASSWORD?.trim();
  if (!email || !password) {
    return null;
  }

  const now = Date.now();
  if (tokenCache && tokenCache.expiresAt > now) {
    return tokenCache.token;
  }

  const body = new URLSearchParams({
    username: email,
    password,
    grant_type: "password",
    client_id: "acled",
  });

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    return null;
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    return null;
  }

  const ttl = (data.expires_in ?? 3600) * 1000;
  tokenCache = {
    token: data.access_token,
    expiresAt: now + Math.min(ttl - 60_000, TOKEN_CACHE_MS),
  };
  return data.access_token;
}

type AcledRow = {
  event_id_cnty?: string;
  latitude?: string;
  longitude?: string;
  event_date?: string;
  event_type?: string;
  sub_event_type?: string;
  fatalities?: string;
  location?: string;
  country?: string;
  notes?: string;
};

function normalizeRow(row: AcledRow): ConflictEvent | null {
  const lat = Number(row.latitude);
  const lon = Number(row.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return null;
  }
  return {
    id: row.event_id_cnty ?? `${lat},${lon},${row.event_date}`,
    latitude: lat,
    longitude: lon,
    date: row.event_date ?? "",
    eventType: row.event_type ?? "Event",
    subEventType: row.sub_event_type ?? null,
    fatalities: row.fatalities ? Number(row.fatalities) : null,
    location: row.location ?? null,
    country: row.country ?? null,
    notes: row.notes ?? null,
  };
}

function monitoredAcledCountries(): string[] {
  const names = new Set<string>();
  for (const conflict of ONGOING_CONFLICTS) {
    const meta = CONFLICT_META_BY_ID[conflict.id];
    if (meta?.acledCountry) {
      names.add(meta.acledCountry);
    } else {
      names.add(conflict.label);
    }
  }
  return [...names];
}

export async function fetchAcledEvents(options: {
  country?: string;
  days: number;
  global?: boolean;
}): Promise<{ events: ConflictEvent[]; error?: string }> {
  const days = Math.min(Math.max(options.days, 1), 90);
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - days);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);

  const params: Record<string, string> = {
    limit: "5000",
    event_date_where: "BETWEEN",
    event_date: `${fmt(start)}|${fmt(end)}`,
    fields:
      "event_id_cnty|latitude|longitude|event_date|event_type|sub_event_type|fatalities|location|country|notes",
  };

  if (options.global) {
    params.country = monitoredAcledCountries().join("|");
  } else if (options.country) {
    params.country = options.country;
  } else {
    return { events: [], error: "country or global required" };
  }

  const key = cacheKey({ ...params, global: options.global ? "1" : "0" });
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { events: cached.events };
  }

  const token = await getAccessToken();
  if (!token) {
    return {
      events: [],
      error: "ACLED credentials not configured (ACLED_EMAIL / ACLED_PASSWORD)",
    };
  }

  const url = new URL(READ_URL);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    return { events: [], error: `ACLED request failed (${res.status})` };
  }

  const json = (await res.json()) as { data?: AcledRow[] };
  const events = (json.data ?? [])
    .map(normalizeRow)
    .filter((e): e is ConflictEvent => e != null);

  responseCache.set(key, {
    events,
    expiresAt: Date.now() + RESPONSE_CACHE_MS,
  });

  return { events };
}

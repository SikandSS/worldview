import { NextResponse } from "next/server";
import {
  parseOpenSkyStates,
  type FlightsApiResponse,
} from "@/lib/opensky";
import { FLIGHT_API_CACHE_MS } from "@/lib/pollIntervals";

const OPENSKY_STATES_URL = "https://opensky-network.org/api/states/all";

let cached: FlightsApiResponse | null = null;
let cachedAt = 0;

let oauthToken: string | null = null;
let oauthExpiresAt = 0;

async function getOAuthToken(): Promise<string | null> {
  const clientId = process.env.OPENSKY_CLIENT_ID;
  const clientSecret = process.env.OPENSKY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return null;
  }

  if (oauthToken && Date.now() < oauthExpiresAt - 60_000) {
    return oauthToken;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const tokenRes = await fetch(
    "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      next: { revalidate: 0 },
    },
  );

  if (!tokenRes.ok) {
    console.error("[flights] OAuth failed", tokenRes.status);
    return null;
  }

  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    expires_in?: number;
  };

  oauthToken = tokenJson.access_token ?? null;
  oauthExpiresAt = Date.now() + (tokenJson.expires_in ?? 1800) * 1000;
  return oauthToken;
}

export async function GET() {
  if (cached && Date.now() - cachedAt < FLIGHT_API_CACHE_MS) {
    return NextResponse.json(cached);
  }

  try {
    const token = await getOAuthToken();
    const headers: HeadersInit = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(OPENSKY_STATES_URL, {
      headers,
      next: { revalidate: 0 },
    });

    if (!res.ok) {
      const body: FlightsApiResponse = {
        time: Math.floor(Date.now() / 1000),
        count: 0,
        aircraft: [],
        error: `OpenSky returned ${res.status}. Add OPENSKY_CLIENT_ID and OPENSKY_CLIENT_SECRET to .env.local for higher limits.`,
      };
      return NextResponse.json(body, { status: 502 });
    }

    const json = (await res.json()) as { time?: number; states?: unknown[] };
    const aircraft = parseOpenSkyStates(json.time ?? 0, json.states ?? null);

    const payload: FlightsApiResponse = {
      time: json.time ?? Math.floor(Date.now() / 1000),
      count: aircraft.length,
      aircraft,
    };

    cached = payload;
    cachedAt = Date.now();

    return NextResponse.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : "OpenSky fetch failed";
    return NextResponse.json(
      {
        time: Math.floor(Date.now() / 1000),
        count: 0,
        aircraft: [],
        error: message,
      } satisfies FlightsApiResponse,
      { status: 500 },
    );
  }
}

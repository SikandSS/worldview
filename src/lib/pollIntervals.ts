/**
 * Client poll intervals tuned to stay under upstream daily limits.
 *
 * OpenSky (anonymous): 400 credits/day; GET /states/all costs 4 credits.
 *   → max ~100 calls/day → interval ≥ 864s. We use 960s (~90 calls, 360 credits).
 *
 * AISStream: one server WebSocket while tracking is on (not billed per HTTP poll).
 *   Client polls only read an in-memory snapshot; 60s keeps UI fresh without
 *   hammering reconnects if the socket drops.
 *
 * CelesTrak TLEs: refetched server-side every 6h; client polls positions every 30s
 *   (SGP4 from cached elements — no extra CelesTrak HTTP per poll).
 */

export const FLIGHT_POLL_MS = 960_000;
export const VESSEL_POLL_MS = 60_000;
export const SATELLITE_POLL_MS = 30_000;

/** Must match TLE_CACHE_MS in src/server/satelliteCatalog.ts */
export const SATELLITE_TLE_CACHE_MS = 6 * 60 * 60 * 1000;

/** Must match FLIGHT_POLL_MS in src/app/api/flights/route.ts */
export const FLIGHT_API_CACHE_MS = FLIGHT_POLL_MS;

/** Client refresh while conflict map layers are active */
export const CONFLICT_MAP_POLL_MS = 30 * 60 * 1000;

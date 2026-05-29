/** Parsed aircraft state from OpenSky /api/states/all */
export type AircraftState = {
  icao24: string;
  callsign: string | null;
  originCountry: string;
  longitude: number;
  latitude: number;
  baroAltitudeM: number | null;
  onGround: boolean;
  velocityMs: number | null;
  trueTrackDeg: number | null;
};

export type FlightsApiResponse = {
  time: number;
  count: number;
  aircraft: AircraftState[];
  error?: string;
};

/**
 * OpenSky state vector indices
 * @see https://openskynetwork.github.io/opensky-api/rest.html
 */
export function parseOpenSkyStates(
  time: number,
  states: unknown[] | null,
): AircraftState[] {
  if (!states) {
    return [];
  }

  const aircraft: AircraftState[] = [];

  for (const row of states) {
    if (!Array.isArray(row) || row.length < 8) {
      continue;
    }

    const lon = row[5] as number | null;
    const lat = row[6] as number | null;
    if (lon == null || lat == null) {
      continue;
    }

    const callsignRaw = row[1] as string | null;
    const callsign =
      callsignRaw != null ? callsignRaw.trim() || null : null;

    aircraft.push({
      icao24: String(row[0]),
      callsign,
      originCountry: String(row[2] ?? ""),
      longitude: lon,
      latitude: lat,
      baroAltitudeM: row[7] as number | null,
      onGround: Boolean(row[8]),
      velocityMs: row[9] as number | null,
      trueTrackDeg: row[10] as number | null,
    });
  }

  return aircraft;
}

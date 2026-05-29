/** Normalized vessel state for map display */
export type VesselState = {
  mmsi: string;
  name: string | null;
  latitude: number;
  longitude: number;
  courseDeg: number | null;
  speedKnots: number | null;
  shipType: string | null;
  destination: string | null;
  navigationalStatus: string | null;
  updatedAt: number;
};

export type VesselsApiResponse = {
  time: number;
  count: number;
  vessels: VesselState[];
  connected: boolean;
  error?: string;
};

const NAV_STATUS: Record<number, string> = {
  0: "Under way",
  1: "At anchor",
  2: "Not under command",
  3: "Restricted manoeuvrability",
  4: "Constrained by draught",
  5: "Moored",
  6: "Aground",
  7: "Engaged in fishing",
  8: "Under way sailing",
  15: "Undefined",
};

export function navigationalStatusLabel(code: number | undefined): string | null {
  if (code === undefined) {
    return null;
  }
  return NAV_STATUS[code] ?? `Status ${code}`;
}

export function sogToKnots(sog: number | undefined): number | null {
  if (sog === undefined || sog >= 102.3) {
    return null;
  }
  return sog;
}

export function headingFromReport(
  trueHeading: number | undefined,
  cog: number | undefined,
): number | null {
  if (trueHeading !== undefined && trueHeading < 360) {
    return trueHeading;
  }
  if (cog !== undefined && cog < 360) {
    return cog;
  }
  return null;
}

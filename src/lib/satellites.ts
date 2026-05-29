/** Normalized satellite state for map display (SGP4 from CelesTrak TLE) */
export type SatelliteState = {
  noradId: number;
  name: string;
  latitude: number;
  longitude: number;
  altitudeKm: number;
  /** Space stations (ISS, Tiangong, etc.) vs visual magnitude list */
  group: "station" | "visual";
};

export type OrbitPoint = {
  latitude: number;
  longitude: number;
  altitudeKm: number;
};

export type SatellitesApiResponse = {
  time: number;
  count: number;
  satellites: SatelliteState[];
  tleUpdatedAt: number | null;
  orbit?: OrbitPoint[];
  orbitNoradId?: number;
  error?: string;
};

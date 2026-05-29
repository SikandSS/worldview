import type { FeatureCollection, Geometry } from "geojson";

/** Normalized ACLED-style conflict event for map display */
export type ConflictEvent = {
  id: string;
  latitude: number;
  longitude: number;
  date: string;
  eventType: string;
  subEventType: string | null;
  fatalities: number | null;
  location: string | null;
  country: string | null;
  notes: string | null;
};

export type ConflictBbox = [west: number, south: number, east: number, north: number];

export type CountryConflictMapTarget = {
  conflictId: string;
  isoA2: string | null;
  countryName: string;
  theater: "ukraine" | null;
  bbox: ConflictBbox | null;
};

export type DeepStateLayerPayload = {
  updatedAt: number | null;
  attribution: string;
  occupied: FeatureCollection | null;
  frontline: FeatureCollection | null;
  error?: string;
};

export type AcledApiResponse = {
  time: number;
  count: number;
  events: ConflictEvent[];
  error?: string;
};

export type ConflictNewsItem = {
  title: string;
  url: string;
  date: string | null;
  source: string | null;
};

export type ConflictNewsResponse = {
  count: number;
  items: ConflictNewsItem[];
  error?: string;
};

export type ConflictMapLayers = {
  bbox: ConflictBbox | null;
  deepState: DeepStateLayerPayload | null;
  countryEvents: ConflictEvent[];
  globalEvents: ConflictEvent[];
};

export function isUkraineTheater(isoA2: string | null): boolean {
  if (!isoA2) {
    return false;
  }
  return ["UA", "RU", "PS", "IL", "GZ"].includes(isoA2.toUpperCase());
}

export function emptyConflictLayers(): ConflictMapLayers {
  return {
    bbox: null,
    deepState: null,
    countryEvents: [],
    globalEvents: [],
  };
}

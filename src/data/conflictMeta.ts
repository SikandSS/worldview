import type { ConflictBbox } from "@/lib/conflicts";

export type ConflictMeta = {
  bbox: ConflictBbox;
  theater?: "ukraine";
  acledCountry?: string;
};

/** Approximate country/region bounds for map focus and placeholders */
export const CONFLICT_META_BY_ID: Record<string, ConflictMeta> = {
  ukraine: {
    bbox: [22, 44, 40, 52.5],
    theater: "ukraine",
    acledCountry: "Ukraine",
  },
  gaza: {
    bbox: [34, 31, 36, 32.5],
    theater: "ukraine",
    acledCountry: "Palestine",
  },
  israel: {
    bbox: [34, 29.5, 36.5, 33.5],
    theater: "ukraine",
    acledCountry: "Israel",
  },
  sudan: { bbox: [21.5, 8.5, 39, 23.5], acledCountry: "Sudan" },
  myanmar: { bbox: [92, 9.5, 101.5, 28.5], acledCountry: "Myanmar" },
  yemen: { bbox: [42, 12, 54.5, 19], acledCountry: "Yemen" },
  syria: { bbox: [35.5, 32.3, 42.5, 37.5], acledCountry: "Syria" },
  drc: {
    bbox: [12, -14, 31.5, 5.5],
    acledCountry: "Democratic Republic of Congo",
  },
  sahel: { bbox: [-12, 10, 16, 25], acledCountry: "Mali" },
  somalia: { bbox: [40.5, -2.5, 51.5, 12], acledCountry: "Somalia" },
  "south-sudan": {
    bbox: [23.5, 3.5, 35.5, 12],
    acledCountry: "South Sudan",
  },
  libya: { bbox: [9, 19.5, 25.5, 33.5], acledCountry: "Libya" },
  afghanistan: {
    bbox: [60.5, 29, 75, 38.5],
    acledCountry: "Afghanistan",
  },
  ethiopia: { bbox: [33, 3, 48, 15], acledCountry: "Ethiopia" },
  lebanon: { bbox: [35, 33, 36.7, 34.7], acledCountry: "Lebanon" },
  iraq: { bbox: [38.5, 29, 49, 37.5], acledCountry: "Iraq" },
  mozambique: {
    bbox: [30, -27, 41, -10],
    acledCountry: "Mozambique",
  },
  haiti: { bbox: [-75, 18, -71.5, 20], acledCountry: "Haiti" },
};

export function getConflictMeta(conflictId: string): ConflictMeta | null {
  return CONFLICT_META_BY_ID[conflictId] ?? null;
}

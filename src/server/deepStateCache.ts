import type { FeatureCollection } from "geojson";
import type { DeepStateLayerPayload } from "@/lib/conflicts";

const CACHE_MS = 20 * 60 * 1000;

const DEFAULT_TERRITORY_URL =
  "https://raw.githubusercontent.com/ukraine-data/geojson/main/deepstate/latest.geojson";

const ATTRIBUTION = "Source: DeepState Map (community mirror)";

type CacheEntry = {
  expiresAt: number;
  payload: DeepStateLayerPayload;
};

let cache: CacheEntry | null = null;

function asFeatureCollection(value: unknown): FeatureCollection | null {
  if (!value || typeof value !== "object") {
    return null;
  }
  const obj = value as Record<string, unknown>;
  if (obj.type === "FeatureCollection" && Array.isArray(obj.features)) {
    return obj as unknown as FeatureCollection;
  }
  if (obj.type === "Feature") {
    return {
      type: "FeatureCollection",
      features: [obj as unknown as FeatureCollection["features"][0]],
    };
  }
  return null;
}

function splitLayers(
  collection: FeatureCollection,
): { occupied: FeatureCollection; frontline: FeatureCollection } {
  const occupied: FeatureCollection = { type: "FeatureCollection", features: [] };
  const frontline: FeatureCollection = { type: "FeatureCollection", features: [] };

  for (const feature of collection.features) {
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const name = String(props.name ?? props.type ?? props.layer ?? "").toLowerCase();
    const isFront =
      name.includes("front") ||
      name.includes("line") ||
      props.stroke === "frontline";

    if (isFront) {
      frontline.features.push(feature);
    } else {
      occupied.features.push(feature);
    }
  }

  if (!frontline.features.length && !occupied.features.length) {
    occupied.features.push(...collection.features);
  } else if (!frontline.features.length && occupied.features.length) {
    const half = Math.ceil(occupied.features.length / 2);
    frontline.features.push(...occupied.features.splice(half));
  }

  return { occupied, frontline };
}

async function fetchGeoJson(url: string): Promise<FeatureCollection | null> {
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });
  if (!res.ok) {
    return null;
  }
  const json: unknown = await res.json();
  return asFeatureCollection(json);
}

export async function getDeepStateLayers(): Promise<DeepStateLayerPayload> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) {
    return cache.payload;
  }

  const url = process.env.DEEPSTATE_GEOJSON_URL?.trim() || DEFAULT_TERRITORY_URL;

  try {
    let collection = await fetchGeoJson(url);

    if (!collection?.features?.length) {
      const alt = process.env.DEEPSTATE_GEOJSON_ALT_URL?.trim();
      if (alt) {
        collection = await fetchGeoJson(alt);
      }
    }

    if (!collection?.features?.length) {
      const empty: DeepStateLayerPayload = {
        updatedAt: null,
        attribution: ATTRIBUTION,
        occupied: null,
        frontline: null,
        error: "DeepState GeoJSON unavailable",
      };
      cache = { expiresAt: now + 5 * 60 * 1000, payload: empty };
      return empty;
    }

    const { occupied, frontline } = splitLayers(collection);
    const payload: DeepStateLayerPayload = {
      updatedAt: now,
      attribution: ATTRIBUTION,
      occupied: occupied.features.length ? occupied : null,
      frontline: frontline.features.length ? frontline : null,
    };

    cache = { expiresAt: now + CACHE_MS, payload };
    return payload;
  } catch {
    const payload: DeepStateLayerPayload = {
      updatedAt: null,
      attribution: ATTRIBUTION,
      occupied: null,
      frontline: null,
      error: "Failed to fetch DeepState data",
    };
    cache = { expiresAt: now + 5 * 60 * 1000, payload };
    return payload;
  }
}

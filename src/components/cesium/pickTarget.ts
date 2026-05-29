import type { Viewer } from "cesium";
import type { AircraftState } from "@/lib/opensky";
import type { VesselState } from "@/lib/aisstream";
import type { SatelliteState } from "@/lib/satellites";
import type { ConflictEvent } from "@/lib/conflicts";

/** Resolve Cesium pick result to our primitive id payload (transport only). */
export function resolveTransportId(picked: unknown): unknown {
  if (picked == null || typeof picked !== "object") {
    return null;
  }

  const obj = picked as Record<string, unknown>;

  if ("id" in obj && obj.id != null && typeof obj.id === "object") {
    const id = obj.id;
    if (isAircraft(id) || isVessel(id) || isSatellite(id)) {
      return id;
    }
  }

  if ("primitive" in obj && obj.primitive != null) {
    const primitive = obj.primitive as Record<string, unknown>;
    if ("id" in primitive && primitive.id != null && typeof primitive.id === "object") {
      const id = primitive.id;
      if (isAircraft(id) || isVessel(id) || isSatellite(id)) {
        return id;
      }
    }
  }

  return null;
}

export function pickTransportAt(
  viewer: Viewer,
  position: import("cesium").Cartesian2,
  limit = 12,
): AircraftState | VesselState | SatelliteState | null {
  const drilled = viewer.scene.drillPick(position, limit);
  for (const picked of drilled) {
    const id = resolveTransportId(picked);
    if (isAircraft(id)) {
      return id;
    }
    if (isVessel(id)) {
      return id;
    }
    if (isSatellite(id)) {
      return id;
    }
  }
  return null;
}

export function isAircraft(target: unknown): target is AircraftState {
  return (
    target != null &&
    typeof target === "object" &&
    "icao24" in target &&
    !("mmsi" in target) &&
    !("noradId" in target)
  );
}

export function isVessel(target: unknown): target is VesselState {
  return (
    target != null &&
    typeof target === "object" &&
    "mmsi" in target &&
    !("icao24" in target) &&
    !("noradId" in target)
  );
}

export function isConflictEvent(target: unknown): target is ConflictEvent {
  return (
    target != null &&
    typeof target === "object" &&
    "eventType" in target &&
    "latitude" in target &&
    "longitude" in target &&
    !("icao24" in target) &&
    !("mmsi" in target) &&
    !("noradId" in target)
  );
}

export function pickConflictEventAt(
  viewer: Viewer,
  position: import("cesium").Cartesian2,
  limit = 12,
): ConflictEvent | null {
  const drilled = viewer.scene.drillPick(position, limit);
  for (const picked of drilled) {
    const obj = picked as Record<string, unknown>;
    const id =
      obj.id ??
      (obj.primitive as Record<string, unknown> | undefined)?.id;
    if (isConflictEvent(id)) {
      return id;
    }
  }
  return null;
}

export function isSatellite(target: unknown): target is SatelliteState {
  return (
    target != null &&
    typeof target === "object" &&
    "noradId" in target &&
    "altitudeKm" in target
  );
}

/** @deprecated use resolveTransportId */
export function resolvePickTarget(picked: unknown): unknown {
  return resolveTransportId(picked);
}

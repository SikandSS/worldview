import booleanPointInPolygon from "@turf/boolean-point-in-polygon";
import area from "@turf/area";
import { point } from "@turf/helpers";
import type {
  Viewer,
  GeoJsonDataSource,
  ScreenSpaceEventHandler,
} from "cesium";
import type {
  Feature,
  FeatureCollection,
  Polygon,
  MultiPolygon,
} from "geojson";
import type { BorderLayers } from "@/components/cesium/applyViewMode";
import { pickConflictEventAt, pickTransportAt } from "@/components/cesium/pickTarget";
import type { ConflictEvent } from "@/lib/conflicts";
import { getOngoingConflict } from "@/data/ongoingConflicts";
import type { OngoingConflict } from "@/data/ongoingConflicts";
import { configureStablePolygons } from "@/components/cesium/geoJsonLayer";
import type { AircraftState } from "@/lib/opensky";
import type { VesselState } from "@/lib/aisstream";
import type { SatelliteState } from "@/lib/satellites";
import { simplifyCountryFeature } from "@/lib/simplifyGeoJson";

type CesiumModule = typeof import("cesium");

export type CountryInfo = {
  name: string;
  isoA2: string | null;
  isoA3: string | null;
};

export type GlobePick =
  | { type: "country"; country: CountryInfo; conflict: OngoingConflict | null }
  | { type: "conflictEvent"; event: ConflictEvent }
  | { type: "aircraft"; aircraft: AircraftState }
  | { type: "vessel"; vessel: VesselState }
  | { type: "satellite"; satellite: SatelliteState };

function readCountryInfoFromFeature(
  feature: Feature<Polygon | MultiPolygon>,
): CountryInfo {
  const props = feature.properties ?? {};
  const name =
    props.NAME ?? props.ADMIN ?? props.SOVEREIGNT ?? props.name ?? "Unknown";
  const isoA2Raw = props.ISO_A2 ?? props.iso_a2 ?? null;
  const isoA3Raw = props.ISO_A3 ?? props.sov_a3 ?? props.SOV_A3 ?? null;
  const isoA2 =
    isoA2Raw != null && isoA2Raw !== "-99"
      ? String(isoA2Raw).trim()
      : null;
  const isoA3 =
    isoA3Raw != null && isoA3Raw !== "-99"
      ? String(isoA3Raw).trim()
      : null;

  return {
    name: String(name).trim(),
    isoA2: isoA2 && isoA2.length >= 2 ? isoA2 : null,
    isoA3: isoA3 && isoA3.length >= 3 ? isoA3 : null,
  };
}

function pickGlobeCartographic(
  Cesium: CesiumModule,
  viewer: Viewer,
  screenPosition: ScreenSpaceEventHandler.PositionedEvent["position"],
): { longitude: number; latitude: number } | null {
  const ellipsoid = viewer.scene.globe.ellipsoid;

  let cartesian = viewer.camera.pickEllipsoid(screenPosition, ellipsoid);

  if (!cartesian && viewer.scene.pickPositionSupported) {
    cartesian = viewer.scene.pickPosition(screenPosition);
  }

  if (!cartesian) {
    const ray = viewer.camera.getPickRay(screenPosition);
    if (ray) {
      cartesian = viewer.scene.globe.pick(ray, viewer.scene) ?? undefined;
    }
  }

  if (!cartesian) {
    return null;
  }

  const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
  return {
    longitude: Cesium.Math.toDegrees(cartographic.longitude),
    latitude: Cesium.Math.toDegrees(cartographic.latitude),
  };
}

function findCountryFeatureAtPoint(
  borders: BorderLayers,
  longitude: number,
  latitude: number,
): Feature<Polygon | MultiPolygon> | null {
  const clickPoint = point([longitude, latitude]);
  let best: Feature<Polygon | MultiPolygon> | null = null;
  let bestArea = Number.POSITIVE_INFINITY;

  for (const feature of borders.countryFeatures.features) {
    if (!feature.geometry) {
      continue;
    }
    try {
      if (!booleanPointInPolygon(clickPoint, feature)) {
        continue;
      }
    } catch {
      continue;
    }

    const polygonArea = area(feature);
    if (polygonArea < bestArea) {
      bestArea = polygonArea;
      best = feature;
    }
  }

  return best;
}

export type GlobePickHandle = {
  destroy: () => void;
  clearPick: () => void;
};

export function setupCountryPick(
  Cesium: CesiumModule,
  viewer: Viewer,
  borders: BorderLayers,
  onPick: (pick: GlobePick | null) => void,
): GlobePickHandle {
  viewer.scene.pickTranslucentDepth = true;

  let highlightLayer: GeoJsonDataSource | null = null;

  const clearHighlight = async () => {
    if (highlightLayer) {
      await viewer.dataSources.remove(highlightLayer, true);
      highlightLayer = null;
      viewer.scene.requestRender();
    }
  };

  const showHighlight = async (feature: Feature<Polygon | MultiPolygon>) => {
    await clearHighlight();

    const simplified = simplifyCountryFeature(feature, 0.08);

    const collection: FeatureCollection<Polygon | MultiPolygon> = {
      type: "FeatureCollection",
      features: [simplified],
    };

    highlightLayer = await Cesium.GeoJsonDataSource.load(collection, {
      stroke: Cesium.Color.fromCssColorString("#93c5fd"),
      fill: Cesium.Color.fromCssColorString("#2563eb").withAlpha(0.72),
      strokeWidth: 2,
    });

    configureStablePolygons(Cesium, highlightLayer);
    await viewer.dataSources.add(highlightLayer);
    viewer.scene.requestRender();
  };

  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

  handler.setInputAction(
    (movement: ScreenSpaceEventHandler.PositionedEvent) => {
      void (async () => {
        const coords = pickGlobeCartographic(Cesium, viewer, movement.position);

        if (coords) {
          const feature = findCountryFeatureAtPoint(
            borders,
            coords.longitude,
            coords.latitude,
          );

          if (feature) {
            const country = readCountryInfoFromFeature(feature);
            await showHighlight(feature);
            onPick({
              type: "country",
              country,
              conflict: getOngoingConflict(country),
            });
            return;
          }
        }

        const conflictEvent = pickConflictEventAt(viewer, movement.position);
        if (conflictEvent) {
          await clearHighlight();
          onPick({ type: "conflictEvent", event: conflictEvent });
          return;
        }

        const transport = pickTransportAt(viewer, movement.position);
        if (transport) {
          await clearHighlight();
          if ("icao24" in transport) {
            onPick({ type: "aircraft", aircraft: transport });
          } else if ("mmsi" in transport) {
            onPick({ type: "vessel", vessel: transport });
          } else {
            onPick({ type: "satellite", satellite: transport });
          }
          return;
        }

        await clearHighlight();
        onPick(null);
      })();
    },
    Cesium.ScreenSpaceEventType.LEFT_CLICK,
  );

  const clearPick = () => {
    void clearHighlight();
  };

  return {
    destroy: () => {
      void clearHighlight();
      handler.destroy();
    },
    clearPick,
  };
}

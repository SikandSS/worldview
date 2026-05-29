import type { GeoJsonDataSource, Viewer } from "cesium";
import type { ConflictEvent, ConflictMapLayers } from "@/lib/conflicts";
import type { FeatureCollection } from "geojson";

type CesiumModule = typeof import("cesium");

export type ConflictLayerHandle = {
  setLayers: (layers: ConflictMapLayers) => void;
  clear: () => void;
  destroy: () => void;
};

function bboxRing(
  Cesium: CesiumModule,
  bbox: [number, number, number, number],
): import("cesium").Cartesian3[] {
  const [west, south, east, north] = bbox;
  return [
    Cesium.Cartesian3.fromDegrees(west, south),
    Cesium.Cartesian3.fromDegrees(east, south),
    Cesium.Cartesian3.fromDegrees(east, north),
    Cesium.Cartesian3.fromDegrees(west, north),
    Cesium.Cartesian3.fromDegrees(west, south),
  ];
}

async function loadGeoJson(
  Cesium: CesiumModule,
  viewer: Viewer,
  collection: FeatureCollection | null,
  options: {
    stroke: import("cesium").Color;
    fill?: import("cesium").Color;
    strokeWidth: number;
  },
): Promise<GeoJsonDataSource | null> {
  if (!collection?.features?.length) {
    return null;
  }

  const ds = await Cesium.GeoJsonDataSource.load(collection, {
    stroke: options.stroke,
    fill: options.fill,
    strokeWidth: options.strokeWidth,
    clampToGround: true,
  });
  await viewer.dataSources.add(ds);
  return ds;
}

export function createConflictLayer(
  Cesium: CesiumModule,
  viewer: Viewer,
): ConflictLayerHandle {
  const eventPoints = viewer.scene.primitives.add(
    new Cesium.PointPrimitiveCollection(),
  );

  const dataSources: GeoJsonDataSource[] = [];
  const bboxEntities: import("cesium").Entity[] = [];

  let loadGeneration = 0;

  const clearAll = async () => {
    eventPoints.removeAll();
    for (const ds of [...dataSources]) {
      await viewer.dataSources.remove(ds, true);
    }
    dataSources.length = 0;
    for (const entity of bboxEntities) {
      viewer.entities.remove(entity);
    }
    bboxEntities.length = 0;
    viewer.scene.requestRender();
  };

  const clear = () => {
    void clearAll();
  };

  const setLayers = (layers: ConflictMapLayers) => {
    const generation = ++loadGeneration;

    void (async () => {
      await clearAll();
      if (generation !== loadGeneration || viewer.isDestroyed()) {
        return;
      }

      if (layers.bbox) {
        const entity = viewer.entities.add({
          polyline: {
            positions: bboxRing(Cesium, layers.bbox),
            width: 2,
            material: Cesium.Color.fromCssColorString("#f87171").withAlpha(0.85),
            clampToGround: true,
          },
        });
        bboxEntities.push(entity);
      }

      if (layers.deepState?.occupied) {
        const ds = await loadGeoJson(Cesium, viewer, layers.deepState.occupied, {
          stroke: Cesium.Color.fromCssColorString("#dc2626"),
          fill: Cesium.Color.fromCssColorString("#7f1d1d").withAlpha(0.35),
          strokeWidth: 1,
        });
        if (ds && generation === loadGeneration) {
          dataSources.push(ds);
        }
      }

      if (layers.deepState?.frontline) {
        const ds = await loadGeoJson(Cesium, viewer, layers.deepState.frontline, {
          stroke: Cesium.Color.fromCssColorString("#fecaca"),
          strokeWidth: 2.5,
        });
        if (ds && generation === loadGeneration) {
          dataSources.push(ds);
        }
      }

      const seen = new Set<string>();
      const allEvents = [...layers.countryEvents, ...layers.globalEvents].filter(
        (event) => {
          if (seen.has(event.id)) {
            return false;
          }
          seen.add(event.id);
          return true;
        },
      );

      for (const event of allEvents) {
      const fat = event.fatalities ?? 0;
      const size = fat > 10 ? 7 : fat > 0 ? 5 : 4;
      eventPoints.add({
        id: event,
        position: Cesium.Cartesian3.fromDegrees(
          event.longitude,
          event.latitude,
          0,
        ),
        pixelSize: size,
        color:
          fat > 0
            ? Cesium.Color.fromCssColorString("#ef4444")
            : Cesium.Color.fromCssColorString("#fb923c"),
        outlineColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.7),
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      });
      }

      viewer.scene.requestRender();
    })();
  };

  const destroy = () => {
    if (!viewer.isDestroyed()) {
      clear();
      viewer.scene.primitives.remove(eventPoints);
    }
  };

  return { setLayers, clear, destroy };
}

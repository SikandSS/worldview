import type { GeoJsonDataSource, Entity } from "cesium";

type CesiumModule = typeof import("cesium");

/** Avoid Rhumb-line subdivision crashes on complex polygons (Cesium worker bug). */
export function configureStablePolygons(
  Cesium: CesiumModule,
  dataSource: GeoJsonDataSource,
): void {
  const granularity = Cesium.Math.toRadians(4);

  for (const entity of dataSource.entities.values) {
    if (entity.polygon) {
      entity.polygon.arcType = new Cesium.ConstantProperty(
        Cesium.ArcType.GEODESIC,
      );
      entity.polygon.granularity = new Cesium.ConstantProperty(granularity);
    }
    if (entity.polyline) {
      entity.polyline.arcType = new Cesium.ConstantProperty(
        Cesium.ArcType.GEODESIC,
      );
    }
  }
}

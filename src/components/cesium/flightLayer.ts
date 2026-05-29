import type { Viewer } from "cesium";
import type { AircraftState } from "@/lib/opensky";

type CesiumModule = typeof import("cesium");

export type FlightLayerHandle = {
  update: (aircraft: AircraftState[]) => void;
  destroy: () => void;
};

export function createFlightLayer(
  Cesium: CesiumModule,
  viewer: Viewer,
): FlightLayerHandle {
  const points = viewer.scene.primitives.add(
    new Cesium.PointPrimitiveCollection(),
  );

  const update = (aircraft: AircraftState[]) => {
    points.removeAll();

    for (const flight of aircraft) {
      const altM = flight.baroAltitudeM ?? (flight.onGround ? 0 : 10_000);
      const altitude = Math.max(0, altM);

      points.add({
        id: flight,
        position: Cesium.Cartesian3.fromDegrees(
          flight.longitude,
          flight.latitude,
          altitude,
        ),
        pixelSize: flight.onGround ? 4 : 6,
        color: flight.onGround
          ? Cesium.Color.fromCssColorString("#94a3b8")
          : Cesium.Color.fromCssColorString("#22d3ee"),
        outlineColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.6),
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(500_000, 1.2, 12_000_000, 0.4),
      });
    }

    viewer.scene.requestRender();
  };

  const destroy = () => {
    if (!viewer.isDestroyed()) {
      viewer.scene.primitives.remove(points);
      viewer.scene.requestRender();
    }
  };

  return { update, destroy };
}

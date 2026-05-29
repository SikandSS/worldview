import type { Viewer } from "cesium";
import type { VesselState } from "@/lib/aisstream";

type CesiumModule = typeof import("cesium");

function vesselColor(Cesium: CesiumModule, vessel: VesselState) {
  const sog = vessel.speedKnots ?? 0;
  if (sog < 0.5) {
    return Cesium.Color.fromCssColorString("#94a3b8");
  }
  return Cesium.Color.fromCssColorString("#fbbf24");
}

export type VesselLayerHandle = {
  update: (vessels: VesselState[]) => void;
  destroy: () => void;
};

export function createVesselLayer(
  Cesium: CesiumModule,
  viewer: Viewer,
): VesselLayerHandle {
  const points = viewer.scene.primitives.add(
    new Cesium.PointPrimitiveCollection(),
  );

  const update = (vessels: VesselState[]) => {
    points.removeAll();

    for (const vessel of vessels) {
      const idle = (vessel.speedKnots ?? 0) < 0.5;

      points.add({
        id: vessel,
        position: Cesium.Cartesian3.fromDegrees(
          vessel.longitude,
          vessel.latitude,
          0,
        ),
        pixelSize: idle ? 4 : 6,
        color: vesselColor(Cesium, vessel),
        outlineColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.6),
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(300_000, 1.2, 10_000_000, 0.4),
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

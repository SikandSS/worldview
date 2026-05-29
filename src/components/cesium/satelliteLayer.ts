import type { Entity, Viewer } from "cesium";
import type { OrbitPoint, SatelliteState } from "@/lib/satellites";

type CesiumModule = typeof import("cesium");

export type SatelliteLayerHandle = {
  update: (satellites: SatelliteState[]) => void;
  setOrbit: (noradId: number | null, orbit: OrbitPoint[] | null) => void;
  destroy: () => void;
};

function satelliteColor(Cesium: CesiumModule, sat: SatelliteState) {
  if (sat.group === "station") {
    return Cesium.Color.fromCssColorString("#f8fafc");
  }
  return Cesium.Color.fromCssColorString("#c4b5fd");
}

export function createSatelliteLayer(
  Cesium: CesiumModule,
  viewer: Viewer,
): SatelliteLayerHandle {
  const points = viewer.scene.primitives.add(
    new Cesium.PointPrimitiveCollection(),
  );

  let orbitEntity: Entity | null = null;

  const removeOrbit = () => {
    if (orbitEntity) {
      viewer.entities.remove(orbitEntity);
      orbitEntity = null;
      viewer.scene.requestRender();
    }
  };

  const update = (satellites: SatelliteState[]) => {
    points.removeAll();

    for (const sat of satellites) {
      const isStation = sat.group === "station";

      points.add({
        id: sat,
        position: Cesium.Cartesian3.fromDegrees(
          sat.longitude,
          sat.latitude,
          sat.altitudeKm * 1000,
        ),
        pixelSize: isStation ? 7 : 5,
        color: satelliteColor(Cesium, sat),
        outlineColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.7),
        outlineWidth: 1,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        scaleByDistance: new Cesium.NearFarScalar(2_000_000, 1.3, 20_000_000, 0.45),
      });
    }

    viewer.scene.requestRender();
  };

  const setOrbit = (noradId: number | null, orbit: OrbitPoint[] | null) => {
    removeOrbit();

    if (noradId == null || !orbit || orbit.length < 2) {
      return;
    }

    const positions: number[] = [];
    for (const p of orbit) {
      positions.push(p.longitude, p.latitude, p.altitudeKm * 1000);
    }

    orbitEntity = viewer.entities.add({
      id: `orbit-${noradId}`,
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArrayHeights(positions),
        width: 1.5,
        material: Cesium.Color.fromCssColorString("#e2e8f0").withAlpha(0.55),
        arcType: Cesium.ArcType.NONE,
      },
    });

    viewer.scene.requestRender();
  };

  const destroy = () => {
    if (!viewer.isDestroyed()) {
      removeOrbit();
      viewer.scene.primitives.remove(points);
      viewer.scene.requestRender();
    }
  };

  return { update, setOrbit, destroy };
}

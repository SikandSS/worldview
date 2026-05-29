import type { Viewer, ScreenSpaceEventHandler } from "cesium";
import {
  isAircraft,
  isSatellite,
  isVessel,
  resolveTransportId,
} from "@/components/cesium/pickTarget";
import type { SatelliteState } from "@/lib/satellites";
import type { AircraftState } from "@/lib/opensky";
import type { VesselState } from "@/lib/aisstream";

type CesiumModule = typeof import("cesium");

export type TransportHover =
  | { kind: "aircraft"; target: AircraftState; screenX: number; screenY: number }
  | { kind: "vessel"; target: VesselState; screenX: number; screenY: number }
  | { kind: "satellite"; target: SatelliteState; screenX: number; screenY: number };

export function setupTransportHover(
  Cesium: CesiumModule,
  viewer: Viewer,
  onHover: (hover: TransportHover | null) => void,
): () => void {
  viewer.scene.pickTranslucentDepth = true;
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

  handler.setInputAction(
    (movement: ScreenSpaceEventHandler.MotionEvent) => {
      const id = resolveTransportId(viewer.scene.pick(movement.endPosition));

      if (isSatellite(id)) {
        onHover({
          kind: "satellite",
          target: id,
          screenX: movement.endPosition.x,
          screenY: movement.endPosition.y,
        });
        return;
      }

      if (isAircraft(id)) {
        onHover({
          kind: "aircraft",
          target: id,
          screenX: movement.endPosition.x,
          screenY: movement.endPosition.y,
        });
        return;
      }

      if (isVessel(id)) {
        onHover({
          kind: "vessel",
          target: id,
          screenX: movement.endPosition.x,
          screenY: movement.endPosition.y,
        });
        return;
      }

      onHover(null);
    },
    Cesium.ScreenSpaceEventType.MOUSE_MOVE,
  );

  return () => {
    handler.destroy();
    onHover(null);
  };
}

export { isAircraft, isSatellite, isVessel } from "@/components/cesium/pickTarget";

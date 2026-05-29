"use client";

import { useEffect, useRef } from "react";
import type { Viewer } from "cesium";
import {
  applyViewMode,
  loadBorderLayers,
  type BorderLayers,
} from "@/components/cesium/applyViewMode";
import {
  setupCountryPick,
  type GlobePick,
} from "@/components/cesium/countryPick";
import {
  createFlightLayer,
  type FlightLayerHandle,
} from "@/components/cesium/flightLayer";
import {
  createSatelliteLayer,
  type SatelliteLayerHandle,
} from "@/components/cesium/satelliteLayer";
import {
  createVesselLayer,
  type VesselLayerHandle,
} from "@/components/cesium/vesselLayer";
import {
  createConflictLayer,
  type ConflictLayerHandle,
} from "@/components/cesium/conflictLayer";
import type { ConflictMapLayers } from "@/lib/conflicts";
import type { VesselState } from "@/lib/aisstream";
import type { AircraftState } from "@/lib/opensky";
import type { OrbitPoint, SatelliteState } from "@/lib/satellites";
import type { ViewMode } from "@/lib/viewMode";
import "cesium/Build/Cesium/Widgets/widgets.css";

declare global {
  interface Window {
    CESIUM_BASE_URL?: string;
  }
}

type CesiumGlobeProps = {
  viewMode: ViewMode;
  trackFlights: boolean;
  aircraft: AircraftState[];
  trackVessels: boolean;
  vessels: VesselState[];
  trackSatellites: boolean;
  satellites: SatelliteState[];
  orbitTrack: OrbitPoint[] | null;
  orbitNoradId: number | null;
  selection: import("@/components/hud/EntityDetailCard").EntitySelection | null;
  conflictLayers: ConflictMapLayers;
  conflictFlyBbox: ConflictMapLayers["bbox"];
  onGlobePick?: (pick: GlobePick | null) => void;
  onRegisterClearHighlight?: (clear: (() => void) | null) => void;
};

export function CesiumGlobe({
  viewMode,
  trackFlights,
  aircraft,
  trackVessels,
  vessels,
  trackSatellites,
  satellites,
  orbitTrack,
  orbitNoradId,
  selection,
  conflictLayers,
  conflictFlyBbox,
  onGlobePick,
  onRegisterClearHighlight,
}: CesiumGlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Viewer | null>(null);
  const bordersRef = useRef<BorderLayers | null>(null);
  const cesiumRef = useRef<typeof import("cesium") | null>(null);
  const flightLayerRef = useRef<FlightLayerHandle | null>(null);
  const vesselLayerRef = useRef<VesselLayerHandle | null>(null);
  const satelliteLayerRef = useRef<SatelliteLayerHandle | null>(null);
  const conflictLayerRef = useRef<ConflictLayerHandle | null>(null);
  const onGlobePickRef = useRef(onGlobePick);
  const clearGlobePickRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    onGlobePickRef.current = onGlobePick;
  }, [onGlobePick]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    let cancelled = false;
    let pickHandle: { destroy: () => void; clearPick: () => void } | undefined;

    const init = async () => {
      window.CESIUM_BASE_URL = "/cesium/";

      const Cesium = await import("cesium");
      if (cancelled || !containerRef.current) {
        return;
      }

      cesiumRef.current = Cesium;

      const token = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
      if (token) {
        Cesium.Ion.defaultAccessToken = token;
      }

      const viewer = new Cesium.Viewer(containerRef.current, {
        animation: false,
        timeline: false,
        baseLayerPicker: false,
        geocoder: false,
        homeButton: false,
        sceneModePicker: false,
        navigationHelpButton: false,
        fullscreenButton: false,
        vrButton: false,
        infoBox: false,
        selectionIndicator: false,
        shouldAnimate: false,
        baseLayer: false,
        creditContainer: document.createElement("div"),
      });

      if (cancelled) {
        viewer.destroy();
        return;
      }

      viewerRef.current = viewer;
      bordersRef.current = await loadBorderLayers(Cesium, viewer);
      await applyViewMode(Cesium, viewer, viewMode, bordersRef.current);

      flightLayerRef.current = createFlightLayer(Cesium, viewer);
      vesselLayerRef.current = createVesselLayer(Cesium, viewer);
      satelliteLayerRef.current = createSatelliteLayer(Cesium, viewer);
      conflictLayerRef.current = createConflictLayer(Cesium, viewer);

      pickHandle = setupCountryPick(
        Cesium,
        viewer,
        bordersRef.current,
        (pick) => onGlobePickRef.current?.(pick),
      );
      clearGlobePickRef.current = pickHandle.clearPick;
      onRegisterClearHighlight?.(pickHandle.clearPick);
    };

    void init();

    return () => {
      cancelled = true;
      pickHandle?.destroy();
      clearGlobePickRef.current = null;
      onRegisterClearHighlight?.(null);
      flightLayerRef.current?.destroy();
      flightLayerRef.current = null;
      vesselLayerRef.current?.destroy();
      vesselLayerRef.current = null;
      satelliteLayerRef.current?.destroy();
      satelliteLayerRef.current = null;
      conflictLayerRef.current?.destroy();
      conflictLayerRef.current = null;
      const viewer = viewerRef.current;
      if (viewer && !viewer.isDestroyed()) {
        viewer.destroy();
      }
      viewerRef.current = null;
      bordersRef.current = null;
      cesiumRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    const borders = bordersRef.current;

    if (!viewer || viewer.isDestroyed() || !Cesium || !borders) {
      return;
    }

    void applyViewMode(Cesium, viewer, viewMode, borders);
  }, [viewMode]);

  useEffect(() => {
    const layer = flightLayerRef.current;
    if (!layer) {
      return;
    }

    if (!trackFlights) {
      layer.update([]);
      return;
    }

    layer.update(aircraft);
  }, [trackFlights, aircraft]);

  useEffect(() => {
    const layer = vesselLayerRef.current;
    if (!layer) {
      return;
    }

    if (!trackVessels) {
      layer.update([]);
      return;
    }

    layer.update(vessels);
  }, [trackVessels, vessels]);

  useEffect(() => {
    const layer = satelliteLayerRef.current;
    if (!layer) {
      return;
    }

    if (!trackSatellites) {
      layer.update([]);
      layer.setOrbit(null, null);
      return;
    }

    layer.update(satellites);
  }, [trackSatellites, satellites]);

  useEffect(() => {
    const layer = satelliteLayerRef.current;
    if (!layer || !trackSatellites) {
      return;
    }

    layer.setOrbit(orbitNoradId, orbitTrack);
  }, [trackSatellites, orbitNoradId, orbitTrack]);

  useEffect(() => {
    if (selection == null) {
      clearGlobePickRef.current?.();
    }
  }, [selection]);

  useEffect(() => {
    const layer = conflictLayerRef.current;
    if (!layer) {
      return;
    }

    const hasData =
      conflictLayers.bbox != null ||
      conflictLayers.deepState != null ||
      conflictLayers.countryEvents.length > 0 ||
      conflictLayers.globalEvents.length > 0;

    if (!hasData) {
      layer.clear();
      return;
    }

    layer.setLayers(conflictLayers);
  }, [conflictLayers]);

  const lastFlyBboxRef = useRef<string | null>(null);

  useEffect(() => {
    const viewer = viewerRef.current;
    const Cesium = cesiumRef.current;
    if (!viewer || viewer.isDestroyed() || !Cesium || !conflictFlyBbox) {
      lastFlyBboxRef.current = null;
      return;
    }

    const key = conflictFlyBbox.join(",");
    if (lastFlyBboxRef.current === key) {
      return;
    }
    lastFlyBboxRef.current = key;

    const [west, south, east, north] = conflictFlyBbox;
    viewer.camera.flyTo({
      destination: Cesium.Rectangle.fromDegrees(west, south, east, north),
      duration: 1.2,
    });
  }, [conflictFlyBbox]);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" />;
}

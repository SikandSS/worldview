"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { GlobePick } from "@/components/cesium/countryPick";
import type { EntitySelection } from "@/components/hud/EntityDetailCard";
import { HudShell } from "@/components/hud/HudShell";
import type { CountryApiResponse, CountryDetail } from "@/lib/countryDetail";
import type { VesselState, VesselsApiResponse } from "@/lib/aisstream";
import type { AircraftState, FlightsApiResponse } from "@/lib/opensky";
import {
  FLIGHT_POLL_MS,
  SATELLITE_POLL_MS,
  VESSEL_POLL_MS,
} from "@/lib/pollIntervals";
import type {
  OrbitPoint,
  SatelliteState,
  SatellitesApiResponse,
} from "@/lib/satellites";
import { loadViewMode, saveViewMode, type ViewMode } from "@/lib/viewMode";
import {
  useConflictMapLayers,
  type ConflictMapCountryScope,
} from "@/lib/useConflictMapLayers";

const CesiumGlobe = dynamic(
  () =>
    import("@/components/cesium/CesiumGlobe").then((mod) => mod.CesiumGlobe),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 flex items-center justify-center bg-black">
        <p className="text-sm text-zinc-500">Loading globe…</p>
      </div>
    ),
  },
);

export function WorldviewApp() {
  const [viewMode, setViewMode] = useState<ViewMode>("cinematic");
  const [selection, setSelection] = useState<EntitySelection | null>(null);
  const [trackFlights, setTrackFlights] = useState(false);
  const [aircraft, setAircraft] = useState<AircraftState[]>([]);
  const [flightCount, setFlightCount] = useState(0);
  const [flightError, setFlightError] = useState<string | null>(null);
  const [flightsLoading, setFlightsLoading] = useState(false);
  const [trackVessels, setTrackVessels] = useState(false);
  const [vessels, setVessels] = useState<VesselState[]>([]);
  const [vesselCount, setVesselCount] = useState(0);
  const [vesselError, setVesselError] = useState<string | null>(null);
  const [vesselsLoading, setVesselsLoading] = useState(false);
  const [trackSatellites, setTrackSatellites] = useState(false);
  const [satellites, setSatellites] = useState<SatelliteState[]>([]);
  const [satelliteCount, setSatelliteCount] = useState(0);
  const [satelliteError, setSatelliteError] = useState<string | null>(null);
  const [satellitesLoading, setSatellitesLoading] = useState(false);
  const [orbitTrack, setOrbitTrack] = useState<OrbitPoint[] | null>(null);
  const [conflictMapForCountry, setConflictMapForCountry] =
    useState<ConflictMapCountryScope>(null);
  const [conflictMapGlobal, setConflictMapGlobal] = useState(false);
  const clearHighlightRef = useRef<(() => void) | null>(null);

  const {
    layers: conflictLayers,
    loading: conflictMapLoading,
    error: conflictMapError,
    attribution: conflictMapAttribution,
    newsItems: conflictNewsItems,
    newsLoading: conflictNewsLoading,
    eventCount: conflictEventCount,
    hasDeepState,
    hasEvents,
  } = useConflictMapLayers(conflictMapForCountry, conflictMapGlobal);

  useEffect(() => {
    setViewMode(loadViewMode());
  }, []);

  const fetchOrbit = useCallback(async (noradId: number) => {
    try {
      const res = await fetch(`/api/satellites?orbit=${noradId}`);
      const data = (await res.json()) as SatellitesApiResponse;
      if (data.orbit && data.orbitNoradId === noradId) {
        setOrbitTrack(data.orbit);
      }
    } catch {
      setOrbitTrack(null);
    }
  }, []);

  const handleGlobePick = useCallback(
    (pick: GlobePick | null) => {
      if (!pick) {
        setSelection(null);
        setOrbitTrack(null);
        return;
      }

      switch (pick.type) {
        case "country":
          setOrbitTrack(null);
          setSelection({
            kind: "country",
            country: pick.country,
            conflict: pick.conflict,
            detail: null,
            detailLoading: Boolean(pick.country.isoA2),
            detailError: null,
          });
          break;
        case "aircraft":
          setOrbitTrack(null);
          setSelection({ kind: "aircraft", aircraft: pick.aircraft });
          break;
        case "vessel":
          setOrbitTrack(null);
          setSelection({ kind: "vessel", vessel: pick.vessel });
          break;
        case "satellite":
          setSelection({ kind: "satellite", satellite: pick.satellite });
          void fetchOrbit(pick.satellite.noradId);
          break;
        case "conflictEvent":
          setOrbitTrack(null);
          setSelection({ kind: "conflictEvent", event: pick.event });
          break;
      }
    },
    [fetchOrbit],
  );

  const countryIso =
    selection?.kind === "country" ? selection.country.isoA2 : null;

  useEffect(() => {
    if (selection?.kind !== "country") {
      setConflictMapForCountry(null);
      return;
    }

    if (!selection.conflict) {
      setConflictMapForCountry(null);
      return;
    }

    setConflictMapForCountry((prev) => {
      if (prev?.conflictId === selection.conflict?.id) {
        return prev;
      }
      return null;
    });
  }, [selection?.kind, countryIso, selection?.kind === "country" ? selection.conflict?.id : null]);

  const handleToggleConflictMap = useCallback(() => {
    if (selection?.kind !== "country" || !selection.conflict) {
      return;
    }

    const { conflict, country } = selection;
    const iso = country.isoA2;
    setConflictMapForCountry((prev) =>
      prev?.conflictId === conflict.id
        ? null
        : { conflictId: conflict.id, isoA2: iso },
    );
  }, [selection]);

  const handleCloseDetail = useCallback(() => {
    setSelection(null);
    setOrbitTrack(null);
    setConflictMapForCountry(null);
    clearHighlightRef.current?.();
  }, []);

  const conflictMapActive = Boolean(conflictMapForCountry);

  useEffect(() => {
    if (selection?.kind !== "country") {
      return;
    }

    if (!countryIso || countryIso === "-99") {
      setSelection((prev) =>
        prev?.kind === "country"
          ? { ...prev, detailLoading: false, detailError: null }
          : prev,
      );
      return;
    }

    let cancelled = false;

    const load = async () => {
      setSelection((prev) =>
        prev?.kind === "country" && prev.country.isoA2 === countryIso
          ? { ...prev, detailLoading: true, detailError: null }
          : prev,
      );

      try {
        const res = await fetch(
          `/api/country?code=${encodeURIComponent(countryIso)}`,
        );
        const data = (await res.json()) as CountryApiResponse;

        if (cancelled) {
          return;
        }

        if ("error" in data) {
          setSelection((prev) =>
            prev?.kind === "country" && prev.country.isoA2 === countryIso
              ? { ...prev, detailLoading: false, detailError: data.error }
              : prev,
          );
          return;
        }

        setSelection((prev) =>
          prev?.kind === "country" && prev.country.isoA2 === countryIso
            ? {
                ...prev,
                detail: data as CountryDetail,
                detailLoading: false,
                detailError: null,
              }
            : prev,
        );
      } catch {
        if (!cancelled) {
          setSelection((prev) =>
            prev?.kind === "country" && prev.country.isoA2 === countryIso
              ? {
                  ...prev,
                  detailLoading: false,
                  detailError: "Could not load country profile",
                }
              : prev,
          );
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [countryIso]);

  useEffect(() => {
    if (selection?.kind === "aircraft") {
      const updated = aircraft.find(
        (a) => a.icao24 === selection.aircraft.icao24,
      );
      if (updated) {
        setSelection({ kind: "aircraft", aircraft: updated });
      }
    }
  }, [aircraft, selection?.kind]);

  useEffect(() => {
    if (selection?.kind === "vessel") {
      const updated = vessels.find((v) => v.mmsi === selection.vessel.mmsi);
      if (updated) {
        setSelection({ kind: "vessel", vessel: updated });
      }
    }
  }, [vessels, selection?.kind]);

  useEffect(() => {
    if (selection?.kind === "satellite") {
      const updated = satellites.find(
        (s) => s.noradId === selection.satellite.noradId,
      );
      if (updated) {
        setSelection({ kind: "satellite", satellite: updated });
      }
    }
  }, [satellites, selection?.kind]);

  const fetchFlights = useCallback(async () => {
    setFlightsLoading(true);
    try {
      const res = await fetch("/api/flights");
      const data = (await res.json()) as FlightsApiResponse;
      if (data.error) {
        setFlightError(data.error);
        setAircraft([]);
        setFlightCount(0);
      } else {
        setFlightError(null);
        setAircraft(data.aircraft);
        setFlightCount(data.count);
      }
    } catch {
      setFlightError("Could not load flights");
      setAircraft([]);
      setFlightCount(0);
    } finally {
      setFlightsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!trackFlights) {
      setAircraft([]);
      setFlightCount(0);
      setFlightError(null);
      return;
    }

    void fetchFlights();
    const intervalId = window.setInterval(() => {
      void fetchFlights();
    }, FLIGHT_POLL_MS);

    return () => window.clearInterval(intervalId);
  }, [trackFlights, fetchFlights]);

  const fetchVessels = useCallback(async () => {
    setVesselsLoading(true);
    try {
      const res = await fetch("/api/vessels");
      const data = (await res.json()) as VesselsApiResponse;
      if (data.error && data.count === 0) {
        setVesselError(data.error);
        setVessels([]);
        setVesselCount(0);
      } else {
        setVesselError(data.error ?? null);
        setVessels(data.vessels);
        setVesselCount(data.count);
      }
    } catch {
      setVesselError("Could not load vessels");
      setVessels([]);
      setVesselCount(0);
    } finally {
      setVesselsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!trackVessels) {
      setVessels([]);
      setVesselCount(0);
      setVesselError(null);
      return;
    }

    void fetchVessels();
    const intervalId = window.setInterval(() => {
      void fetchVessels();
    }, VESSEL_POLL_MS);

    return () => window.clearInterval(intervalId);
  }, [trackVessels, fetchVessels]);

  const fetchSatellites = useCallback(async () => {
    setSatellitesLoading(true);
    try {
      const res = await fetch("/api/satellites");
      const data = (await res.json()) as SatellitesApiResponse;
      if (data.error && data.count === 0) {
        setSatelliteError(data.error);
        setSatellites([]);
        setSatelliteCount(0);
      } else {
        setSatelliteError(data.error ?? null);
        setSatellites(data.satellites);
        setSatelliteCount(data.count);
      }
    } catch {
      setSatelliteError("Could not load satellites");
      setSatellites([]);
      setSatelliteCount(0);
    } finally {
      setSatellitesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!trackSatellites) {
      setSatellites([]);
      setSatelliteCount(0);
      setSatelliteError(null);
      setOrbitTrack(null);
      return;
    }

    void fetchSatellites();
    const intervalId = window.setInterval(() => {
      void fetchSatellites();
    }, SATELLITE_POLL_MS);

    return () => window.clearInterval(intervalId);
  }, [trackSatellites, fetchSatellites]);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    saveViewMode(mode);
  }, []);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-black">
      <CesiumGlobe
        viewMode={viewMode}
        trackFlights={trackFlights}
        aircraft={aircraft}
        trackVessels={trackVessels}
        vessels={vessels}
        trackSatellites={trackSatellites}
        satellites={satellites}
        orbitTrack={orbitTrack}
        orbitNoradId={
          selection?.kind === "satellite"
            ? selection.satellite.noradId
            : null
        }
        selection={selection}
        conflictLayers={conflictLayers}
        conflictFlyBbox={conflictLayers.bbox}
        onGlobePick={handleGlobePick}
        onRegisterClearHighlight={(fn) => {
          clearHighlightRef.current = fn;
        }}
      />
      <HudShell
        viewMode={viewMode}
        selection={selection}
        onCloseSelection={handleCloseDetail}
        conflictMapGlobal={conflictMapGlobal}
        conflictMapGlobalLoading={conflictMapLoading && conflictMapGlobal}
        conflictEventCount={conflictEventCount}
        conflictMapError={conflictMapError}
        showConflictFrontlineLegend={hasDeepState}
        showConflictEventsLegend={hasEvents || conflictMapGlobal}
        conflictMapActive={conflictMapActive}
        conflictMapLoading={conflictMapLoading}
        conflictMapAttribution={conflictMapAttribution}
        conflictNewsItems={conflictNewsItems}
        conflictNewsLoading={conflictNewsLoading}
        onToggleConflictMap={handleToggleConflictMap}
        onConflictMapGlobalChange={setConflictMapGlobal}
        trackFlights={trackFlights}
        flightCount={flightCount}
        flightError={flightError}
        flightsLoading={flightsLoading}
        trackVessels={trackVessels}
        vesselCount={vesselCount}
        vesselError={vesselError}
        vesselsLoading={vesselsLoading}
        trackSatellites={trackSatellites}
        satelliteCount={satelliteCount}
        satelliteError={satelliteError}
        satellitesLoading={satellitesLoading}
        onTrackFlightsChange={setTrackFlights}
        onTrackVesselsChange={setTrackVessels}
        onTrackSatellitesChange={setTrackSatellites}
        onViewModeChange={handleViewModeChange}
      />
    </div>
  );
}

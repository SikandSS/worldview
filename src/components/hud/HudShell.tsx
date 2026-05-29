"use client";

import type { ViewMode } from "@/lib/viewMode";
import type { ConflictNewsItem } from "@/lib/conflicts";
import {
  EntityDetailCard,
  type EntitySelection,
} from "@/components/hud/EntityDetailCard";
import { HudPanel } from "@/components/hud/HudPanel";
import { HudTrackingPanel } from "@/components/hud/HudTrackingPanel";

type HudShellProps = {
  viewMode: ViewMode;
  selection: EntitySelection | null;
  onCloseSelection: () => void;
  trackFlights: boolean;
  flightCount: number;
  flightError: string | null;
  flightsLoading: boolean;
  trackVessels: boolean;
  vesselCount: number;
  vesselError: string | null;
  vesselsLoading: boolean;
  trackSatellites: boolean;
  satelliteCount: number;
  satelliteError: string | null;
  satellitesLoading: boolean;
  conflictMapGlobal: boolean;
  conflictMapGlobalLoading: boolean;
  conflictEventCount: number;
  conflictMapError: string | null;
  showConflictFrontlineLegend: boolean;
  showConflictEventsLegend: boolean;
  conflictMapActive: boolean;
  conflictMapLoading: boolean;
  conflictMapAttribution: string | null;
  conflictNewsItems: ConflictNewsItem[];
  conflictNewsLoading: boolean;
  onToggleConflictMap: () => void;
  onConflictMapGlobalChange: (enabled: boolean) => void;
  onTrackFlightsChange: (enabled: boolean) => void;
  onTrackVesselsChange: (enabled: boolean) => void;
  onTrackSatellitesChange: (enabled: boolean) => void;
  onViewModeChange: (mode: ViewMode) => void;
};

export function HudShell({
  viewMode,
  selection,
  onCloseSelection,
  trackFlights,
  flightCount,
  flightError,
  flightsLoading,
  trackVessels,
  vesselCount,
  vesselError,
  vesselsLoading,
  trackSatellites,
  satelliteCount,
  satelliteError,
  satellitesLoading,
  conflictMapGlobal,
  conflictMapGlobalLoading,
  conflictEventCount,
  conflictMapError,
  showConflictFrontlineLegend,
  showConflictEventsLegend,
  conflictMapActive,
  conflictMapLoading,
  conflictMapAttribution,
  conflictNewsItems,
  conflictNewsLoading,
  onToggleConflictMap,
  onConflictMapGlobalChange,
  onTrackFlightsChange,
  onTrackVesselsChange,
  onTrackSatellitesChange,
  onViewModeChange,
}: HudShellProps) {
  const isGis = viewMode === "gis";
  const hasIonToken = Boolean(process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div className="hud-vignette" aria-hidden />
      <div className="hud-frame" aria-hidden>
        <span className="hud-corner hud-corner--tl" />
        <span className="hud-corner hud-corner--tr" />
        <span className="hud-corner hud-corner--bl" />
        <span className="hud-corner hud-corner--br" />
      </div>

      <div className="pointer-events-auto absolute left-0 top-0 p-5 md:p-6">
        <div className="mb-3 flex items-center gap-3">
          <div className="hud-logo" aria-hidden>
            <span className="hud-logo__ring" />
          </div>
          <div>
            <p className="hud-brand">WORLDVIEW</p>
            <p className="hud-tagline">Global situational display</p>
          </div>
        </div>

        {!selection ? (
          <HudPanel title="Intel" subtitle="On-map selection">
            <p className="hud-muted">
              Click land, aircraft, vessels, or satellites on the globe. A
              description panel will appear here.
            </p>
          </HudPanel>
        ) : (
          <EntityDetailCard
            selection={selection}
            onClose={onCloseSelection}
            conflictMapActive={conflictMapActive}
            conflictMapLoading={conflictMapLoading}
            conflictMapError={conflictMapError}
            conflictMapAttribution={conflictMapAttribution}
            conflictNewsItems={conflictNewsItems}
            conflictNewsLoading={conflictNewsLoading}
            onToggleConflictMap={onToggleConflictMap}
          />
        )}
      </div>

      <div className="pointer-events-auto absolute right-0 top-0 p-5 md:p-6">
        <HudPanel title="Display" subtitle="Render mode" align="right">
          <div className="hud-segment" role="group" aria-label="View mode">
            <button
              type="button"
              className={`hud-segment__btn ${!isGis ? "hud-segment__btn--active" : ""}`}
              onClick={() => onViewModeChange("cinematic")}
            >
              Cinematic
            </button>
            <button
              type="button"
              className={`hud-segment__btn ${isGis ? "hud-segment__btn--active" : ""}`}
              onClick={() => onViewModeChange("gis")}
            >
              GIS
            </button>
          </div>
          {!hasIonToken && (
            <p className="hud-warn hud-warn--compact">
              Add Cesium ion token for terrain in GIS mode.
            </p>
          )}
        </HudPanel>

        <div className="mt-3">
          <HudTrackingPanel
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
            conflictMapGlobal={conflictMapGlobal}
            conflictMapGlobalLoading={conflictMapGlobalLoading}
            conflictEventCount={conflictEventCount}
            conflictMapError={conflictMapError}
            onTrackFlightsChange={onTrackFlightsChange}
            onTrackVesselsChange={onTrackVesselsChange}
            onTrackSatellitesChange={onTrackSatellitesChange}
            onConflictMapGlobalChange={onConflictMapGlobalChange}
          />
        </div>
      </div>

      <footer className="pointer-events-auto hud-statusbar">
        <div className="hud-statusbar__inner">
          <div className="hud-legend">
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--air" />
              Airborne
            </span>
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--ground" />
              On ground
            </span>
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--sea" />
              Under way (AIS)
            </span>
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--space" />
              Station
            </span>
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--space-dim" />
              Bright sat
            </span>
            <span className="hud-legend__item">
              <span className="hud-legend__dot hud-legend__dot--select" />
              Selected territory
            </span>
            {showConflictFrontlineLegend ? (
              <span className="hud-legend__item">
                <span className="hud-legend__dot hud-legend__dot--frontline" />
                Frontline
              </span>
            ) : null}
            {showConflictEventsLegend ? (
              <span className="hud-legend__item">
                <span className="hud-legend__dot hud-legend__dot--conflict-event" />
                Conflict events
              </span>
            ) : null}
          </div>
          <p className="hud-statusbar__hint">
            Drag · scroll · click land · {isGis ? "GIS imagery" : "vector borders"}
          </p>
        </div>
      </footer>
    </div>
  );
}

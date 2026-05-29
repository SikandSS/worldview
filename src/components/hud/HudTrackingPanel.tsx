"use client";

import { useId, useState } from "react";

type HudTrackingPanelProps = {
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
  onTrackFlightsChange: (enabled: boolean) => void;
  onTrackVesselsChange: (enabled: boolean) => void;
  onTrackSatellitesChange: (enabled: boolean) => void;
  onConflictMapGlobalChange: (enabled: boolean) => void;
};

type LayerConfig = {
  id: string;
  domain: "air" | "sea" | "space" | "conflict";
  label: string;
  source: string;
  enabled: boolean;
  loading: boolean;
  count: number;
  error: string | null;
  onChange: (enabled: boolean) => void;
};

function LayerCard({ layer }: { layer: LayerConfig }) {
  const countLabel =
    layer.loading ? "···" : layer.error && layer.count === 0 ? "ERR" : layer.count.toLocaleString();

  return (
    <label
      className={`hud-layer-card hud-layer-card--${layer.domain} ${layer.enabled ? "hud-layer-card--on" : ""}`}
    >
      <input
        type="checkbox"
        className="hud-layer-card__input"
        checked={layer.enabled}
        onChange={(e) => layer.onChange(e.target.checked)}
      />
      <span className="hud-layer-card__rail" aria-hidden />
      <span className={`hud-layer-card__glyph hud-layer-card__glyph--${layer.domain}`} aria-hidden />
      <span className="hud-layer-card__copy">
        <span className="hud-layer-card__label">{layer.label}</span>
        <span className="hud-layer-card__source">{layer.source}</span>
      </span>
      <span className="hud-layer-card__end">
        {layer.enabled ? (
          <span
            className={`hud-layer-card__stat ${layer.error ? "hud-layer-card__stat--warn" : ""} ${layer.loading ? "hud-layer-card__stat--pulse" : ""}`}
          >
            {countLabel}
          </span>
        ) : null}
        <span className="hud-layer-card__switch" aria-hidden>
          <span className="hud-layer-card__switch-knob" />
        </span>
      </span>
      {layer.enabled && layer.error ? (
        <span className="hud-layer-card__error">{layer.error}</span>
      ) : null}
    </label>
  );
}

export function HudTrackingPanel({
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
  onTrackFlightsChange,
  onTrackVesselsChange,
  onTrackSatellitesChange,
  onConflictMapGlobalChange,
}: HudTrackingPanelProps) {
  const [open, setOpen] = useState(false);
  const bodyId = useId();

  const layers: LayerConfig[] = [
    {
      id: "flights",
      domain: "air",
      label: "Aircraft",
      source: "OpenSky · ADS-B",
      enabled: trackFlights,
      loading: flightsLoading,
      count: flightCount,
      error: flightError,
      onChange: onTrackFlightsChange,
    },
    {
      id: "vessels",
      domain: "sea",
      label: "Vessels",
      source: "AISStream",
      enabled: trackVessels,
      loading: vesselsLoading,
      count: vesselCount,
      error: vesselError,
      onChange: onTrackVesselsChange,
    },
    {
      id: "satellites",
      domain: "space",
      label: "Satellites",
      source: "CelesTrak · SGP4",
      enabled: trackSatellites,
      loading: satellitesLoading,
      count: satelliteCount,
      error: satelliteError,
      onChange: onTrackSatellitesChange,
    },
    {
      id: "conflicts-global",
      domain: "conflict",
      label: "Global conflict overview",
      source: "ACLED · curated list",
      enabled: conflictMapGlobal,
      loading: conflictMapGlobalLoading,
      count: conflictEventCount,
      error: conflictMapError,
      onChange: onConflictMapGlobalChange,
    },
  ];

  const activeCount = layers.filter((l) => l.enabled).length;

  const setAll = (on: boolean) => {
    onTrackFlightsChange(on);
    onTrackVesselsChange(on);
    onTrackSatellitesChange(on);
    onConflictMapGlobalChange(on);
  };

  return (
    <section
      className={`hud-layers ${open ? "hud-layers--open" : ""} ${activeCount > 0 ? "hud-layers--live" : ""}`}
    >
      <button
        type="button"
        className="hud-layers__head"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="hud-layers__head-copy">
          <span className="hud-layers__kicker">Situational</span>
          <span className="hud-layers__title">Live feeds</span>
        </span>

        <span className="hud-layers__signals" aria-label={`${activeCount} of ${layers.length} feeds active`}>
          {layers.map((layer) => (
            <span
              key={layer.id}
              className={`hud-signal hud-signal--${layer.domain} ${layer.enabled ? "hud-signal--on" : ""}`}
              title={layer.label}
            />
          ))}
        </span>

        {!open && activeCount > 0 ? (
          <span className="hud-layers__badge">{activeCount}</span>
        ) : null}

        <span className="hud-layers__chevron" aria-hidden />
      </button>

      <div id={bodyId} className="hud-layers__body" hidden={!open}>
        <div className="hud-layers__toolbar">
          <button
            type="button"
            className="hud-layers__action"
            onClick={() => setAll(true)}
          >
            Enable all
          </button>
          <span className="hud-layers__toolbar-sep" aria-hidden />
          <button
            type="button"
            className="hud-layers__action"
            onClick={() => setAll(false)}
          >
            Clear
          </button>
        </div>

        <div className="hud-layers__stack">
          {layers.map((layer) => (
            <LayerCard key={layer.id} layer={layer} />
          ))}
        </div>

        <p className="hud-layers__hint">
          Hover markers · click satellite for orbit
        </p>
      </div>
    </section>
  );
}

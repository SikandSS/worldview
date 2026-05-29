"use client";

import type { SatelliteState } from "@/lib/satellites";

type SatelliteTooltipProps = {
  satellite: SatelliteState;
  x: number;
  y: number;
};

export function SatelliteTooltip({ satellite, x, y }: SatelliteTooltipProps) {
  const groupLabel =
    satellite.group === "station" ? "Space station" : "Bright satellite";

  return (
    <div
      className="transport-tooltip transport-tooltip--space"
      style={{ left: x + 16, top: y + 16 }}
      role="tooltip"
    >
      <p className="transport-tooltip__title">{satellite.name}</p>
      <p className="transport-tooltip__badge">Satellite · SGP4 / CelesTrak</p>
      <dl className="transport-tooltip__grid">
        <div>
          <dt>NORAD</dt>
          <dd>{satellite.noradId}</dd>
        </div>
        <div>
          <dt>Type</dt>
          <dd>{groupLabel}</dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{Math.round(satellite.altitudeKm).toLocaleString()} km</dd>
        </div>
        <div>
          <dt>Position</dt>
          <dd>
            {satellite.latitude.toFixed(2)}°, {satellite.longitude.toFixed(2)}°
          </dd>
        </div>
      </dl>
      <p className="transport-tooltip__hint">Click to show orbit path</p>
    </div>
  );
}

"use client";

import type { AircraftState } from "@/lib/opensky";

type FlightTooltipProps = {
  flight: AircraftState;
  x: number;
  y: number;
};

function formatAltitude(m: number | null): string {
  if (m == null) {
    return "—";
  }
  return `${Math.round(m * 3.28084).toLocaleString()} ft`;
}

function formatSpeed(ms: number | null): string {
  if (ms == null) {
    return "—";
  }
  return `${Math.round(ms * 1.94384)} kts`;
}

export function FlightTooltip({ flight, x, y }: FlightTooltipProps) {
  const label = flight.callsign ?? flight.icao24.toUpperCase();

  return (
    <div
      className="transport-tooltip transport-tooltip--air"
      style={{ left: x + 16, top: y + 16 }}
      role="tooltip"
    >
      <p className="transport-tooltip__title">{label}</p>
      <p className="transport-tooltip__badge">Aircraft · ADS-B</p>
      <dl className="transport-tooltip__grid">
        <div>
          <dt>ICAO</dt>
          <dd>{flight.icao24.toUpperCase()}</dd>
        </div>
        <div>
          <dt>Country</dt>
          <dd>{flight.originCountry || "—"}</dd>
        </div>
        <div>
          <dt>Altitude</dt>
          <dd>{formatAltitude(flight.baroAltitudeM)}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>{formatSpeed(flight.velocityMs)}</dd>
        </div>
      </dl>
    </div>
  );
}

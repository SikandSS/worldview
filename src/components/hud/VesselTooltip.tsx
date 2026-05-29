"use client";

import type { VesselState } from "@/lib/aisstream";

type VesselTooltipProps = {
  vessel: VesselState;
  x: number;
  y: number;
};

export function VesselTooltip({ vessel, x, y }: VesselTooltipProps) {
  const label = vessel.name ?? `MMSI ${vessel.mmsi}`;

  return (
    <div
      className="transport-tooltip transport-tooltip--sea"
      style={{ left: x + 16, top: y + 16 }}
      role="tooltip"
    >
      <p className="transport-tooltip__title">{label}</p>
      <p className="transport-tooltip__badge">Vessel · AIS</p>
      <dl className="transport-tooltip__grid">
        <div>
          <dt>MMSI</dt>
          <dd>{vessel.mmsi}</dd>
        </div>
        <div>
          <dt>Speed</dt>
          <dd>
            {vessel.speedKnots != null
              ? `${vessel.speedKnots.toFixed(1)} kts`
              : "—"}
          </dd>
        </div>
        <div>
          <dt>Course</dt>
          <dd>
            {vessel.courseDeg != null ? `${Math.round(vessel.courseDeg)}°` : "—"}
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>{vessel.navigationalStatus ?? "—"}</dd>
        </div>
        {vessel.destination ? (
          <div className="transport-tooltip__wide">
            <dt>Destination</dt>
            <dd>{vessel.destination}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

import type { VesselState } from "@/lib/aisstream";
import type { AircraftState } from "@/lib/opensky";
import type { SatelliteState } from "@/lib/satellites";

function formatAltFt(m: number | null): string {
  if (m == null) {
    return "unknown altitude";
  }
  return `${Math.round(m * 3.28084).toLocaleString()} ft`;
}

function formatSpeedKts(ms: number | null): string {
  if (ms == null) {
    return "speed unknown";
  }
  return `${Math.round(ms * 1.94384)} knots`;
}

export function describeAircraft(flight: AircraftState): string {
  const label = flight.callsign ?? flight.icao24.toUpperCase();
  const reg = flight.originCountry
    ? `Registration country: ${flight.originCountry}.`
    : "";

  if (flight.onGround) {
    return `${label} is an ADS-B aircraft contact reported on the ground. ${reg} Last known position is at the surface.`.trim();
  }

  return `${label} is an airborne ADS-B target at ${formatAltFt(flight.baroAltitudeM)}, ${formatSpeedKts(flight.velocityMs)}. ${reg}`.trim();
}

export function describeVessel(vessel: VesselState): string {
  const name = vessel.name ?? `MMSI ${vessel.mmsi}`;
  const dest = vessel.destination
    ? ` Destination: ${vessel.destination}.`
    : "";
  const status = vessel.navigationalStatus
    ? ` Status: ${vessel.navigationalStatus}.`
    : "";
  const speed =
    vessel.speedKnots != null
      ? ` Speed ${vessel.speedKnots.toFixed(1)} knots.`
      : "";

  return `${name} is a vessel tracked by AIS.${speed}${status}${dest} Positions update from the global AIS stream.`.trim();
}

export function describeSatellite(sat: SatelliteState): string {
  const kind =
    sat.group === "station"
      ? "This is a crewed or space-station class object in low Earth orbit."
      : "This is a visually bright satellite catalogued for naked-eye visibility.";

  return `${sat.name} (NORAD ${sat.noradId}) is propagated with SGP4 from CelesTrak elements. ${kind} Current altitude about ${Math.round(sat.altitudeKm)} km. Click to plot one full orbit.`;
}

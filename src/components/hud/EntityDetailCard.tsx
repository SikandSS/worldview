"use client";

import type { CountryInfo } from "@/components/cesium/countryPick";
import { CountryConflictBlock } from "@/components/hud/CountryConflictBlock";
import type { CountryDetail } from "@/lib/countryDetail";
import type { OngoingConflict } from "@/data/ongoingConflicts";
import {
  describeAircraft,
  describeSatellite,
  describeVessel,
} from "@/lib/entityDescriptions";
import type { VesselState } from "@/lib/aisstream";
import type { AircraftState } from "@/lib/opensky";
import type { SatelliteState } from "@/lib/satellites";
import type { ConflictEvent, ConflictNewsItem } from "@/lib/conflicts";

export type EntitySelection =
  | {
      kind: "country";
      country: CountryInfo;
      conflict: OngoingConflict | null;
      detail: CountryDetail | null;
      detailLoading: boolean;
      detailError: string | null;
    }
  | { kind: "conflictEvent"; event: ConflictEvent }
  | { kind: "aircraft"; aircraft: AircraftState }
  | { kind: "vessel"; vessel: VesselState }
  | { kind: "satellite"; satellite: SatelliteState };

type EntityDetailCardProps = {
  selection: EntitySelection;
  onClose: () => void;
  conflictMapActive: boolean;
  conflictMapLoading: boolean;
  conflictMapError: string | null;
  conflictMapAttribution: string | null;
  conflictNewsItems: ConflictNewsItem[];
  conflictNewsLoading: boolean;
  onToggleConflictMap: () => void;
};

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="entity-detail__row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function EntityDetailCard({
  selection,
  onClose,
  conflictMapActive,
  conflictMapLoading,
  conflictMapError,
  conflictMapAttribution,
  conflictNewsItems,
  conflictNewsLoading,
  onToggleConflictMap,
}: EntityDetailCardProps) {
  const kindClass = `entity-detail--${selection.kind}`;
  let title = "";
  let badge = "";
  let summary = "";
  const rows: { label: string; value: string }[] = [];

  switch (selection.kind) {
    case "country": {
      const { country, conflict, detail, detailLoading, detailError } =
        selection;
      title = detail?.name ?? country.name;
      badge = conflict ? "Territory · conflict zone" : "Territory";
      if (detailLoading) {
        summary = "Loading country profile…";
      } else if (detailError) {
        summary = detailError;
      } else if (detail) {
        summary = detail.summary;
      } else {
        summary = `${country.name} selected on the globe.`;
      }
      if (country.isoA2 || country.isoA3) {
        rows.push({
          label: "ISO",
          value: [country.isoA2, country.isoA3].filter(Boolean).join(" · "),
        });
      }
      if (detail?.capital) {
        rows.push({ label: "Capital", value: detail.capital });
      }
      if (detail?.population != null) {
        rows.push({
          label: "Population",
          value: detail.population.toLocaleString(),
        });
      }
      if (detail?.officialName && detail.officialName !== title) {
        rows.push({ label: "Official", value: detail.officialName });
      }
      break;
    }
    case "aircraft": {
      const { aircraft } = selection;
      title = aircraft.callsign ?? aircraft.icao24.toUpperCase();
      badge = "Aircraft · ADS-B";
      summary = describeAircraft(aircraft);
      rows.push({ label: "ICAO", value: aircraft.icao24.toUpperCase() });
      if (aircraft.originCountry) {
        rows.push({ label: "Country", value: aircraft.originCountry });
      }
      rows.push({
        label: "Position",
        value: `${aircraft.latitude.toFixed(2)}°, ${aircraft.longitude.toFixed(2)}°`,
      });
      rows.push({
        label: "State",
        value: aircraft.onGround ? "On ground" : "Airborne",
      });
      break;
    }
    case "vessel": {
      const { vessel } = selection;
      title = vessel.name ?? `MMSI ${vessel.mmsi}`;
      badge = "Vessel · AIS";
      summary = describeVessel(vessel);
      rows.push({ label: "MMSI", value: vessel.mmsi });
      if (vessel.destination) {
        rows.push({ label: "Destination", value: vessel.destination });
      }
      if (vessel.navigationalStatus) {
        rows.push({ label: "Status", value: vessel.navigationalStatus });
      }
      rows.push({
        label: "Position",
        value: `${vessel.latitude.toFixed(2)}°, ${vessel.longitude.toFixed(2)}°`,
      });
      break;
    }
    case "satellite": {
      const { satellite } = selection;
      title = satellite.name;
      badge = "Satellite · SGP4";
      summary = describeSatellite(satellite);
      rows.push({ label: "NORAD", value: String(satellite.noradId) });
      rows.push({
        label: "Class",
        value: satellite.group === "station" ? "Space station" : "Bright object",
      });
      rows.push({
        label: "Altitude",
        value: `${Math.round(satellite.altitudeKm).toLocaleString()} km`,
      });
      break;
    }
    case "conflictEvent": {
      const { event } = selection;
      title = event.location ?? "Conflict event";
      badge = "Conflict · ACLED";
      summary = event.notes ?? `${event.eventType} reported ${event.date}.`;
      rows.push({ label: "Type", value: event.eventType });
      if (event.subEventType) {
        rows.push({ label: "Subtype", value: event.subEventType });
      }
      rows.push({ label: "Date", value: event.date });
      if (event.country) {
        rows.push({ label: "Country", value: event.country });
      }
      if (event.fatalities != null) {
        rows.push({ label: "Fatalities", value: String(event.fatalities) });
      }
      rows.push({
        label: "Position",
        value: `${event.latitude.toFixed(2)}°, ${event.longitude.toFixed(2)}°`,
      });
      break;
    }
  }

  return (
    <aside
      className={`entity-detail entity-detail--embedded pointer-events-auto ${kindClass}`}
      role="region"
      aria-label={`${title} details`}
    >
      <div className="entity-detail__chrome">
        <span className="entity-detail__corner entity-detail__corner--tl" aria-hidden />
        <span className="entity-detail__corner entity-detail__corner--br" aria-hidden />
      </div>

      <header className="entity-detail__head">
        <div className="entity-detail__titles">
          {selection.kind === "country" && selection.detail?.flagEmoji ? (
            <span className="entity-detail__flag" aria-hidden>
              {selection.detail.flagEmoji}
            </span>
          ) : null}
          <div>
            <p className="entity-detail__badge">{badge}</p>
            <h2 className="entity-detail__title">{title}</h2>
          </div>
        </div>
        <button
          type="button"
          className="entity-detail__close"
          onClick={onClose}
          aria-label="Close details"
        >
          ×
        </button>
      </header>

      {selection.kind === "country" && selection.conflict ? (
        <CountryConflictBlock
          conflict={selection.conflict}
          mapActive={conflictMapActive}
          mapLoading={conflictMapLoading}
          mapError={conflictMapError}
          mapAttribution={conflictMapAttribution}
          newsItems={conflictNewsItems}
          newsLoading={conflictNewsLoading}
          onToggleMap={onToggleConflictMap}
        />
      ) : null}

      <p className="entity-detail__summary">{summary}</p>

      {rows.length > 0 ? (
        <dl className="entity-detail__grid">
          {rows.map((row) => (
            <MetaRow key={row.label} label={row.label} value={row.value} />
          ))}
        </dl>
      ) : null}
    </aside>
  );
}

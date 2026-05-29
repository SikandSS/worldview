"use client";

import type { OngoingConflict } from "@/data/ongoingConflicts";
import type { ConflictNewsItem } from "@/lib/conflicts";

type CountryConflictBlockProps = {
  conflict: OngoingConflict;
  mapActive: boolean;
  mapLoading: boolean;
  mapError: string | null;
  mapAttribution: string | null;
  newsItems: ConflictNewsItem[];
  newsLoading: boolean;
  onToggleMap: () => void;
};

export function CountryConflictBlock({
  conflict,
  mapActive,
  mapLoading,
  mapError,
  mapAttribution,
  newsItems,
  newsLoading,
  onToggleMap,
}: CountryConflictBlockProps) {
  return (
    <section
      className="entity-detail__conflict"
      aria-label="Conflict status"
    >
      <div className="entity-detail__conflict-head">
        <span className="entity-detail__conflict-badge">Ongoing conflict</span>
        {conflict.since ? (
          <span className="entity-detail__conflict-since">
            Since {conflict.since}
          </span>
        ) : null}
      </div>
      <p className="entity-detail__conflict-alert">{conflict.alert}</p>

      <button
        type="button"
        className={`hud-conflict-cta ${mapActive ? "hud-conflict-cta--on" : ""}`}
        onClick={onToggleMap}
        disabled={mapLoading}
        aria-pressed={mapActive}
      >
        <span className="hud-conflict-cta__rail" aria-hidden />
        <span className="hud-conflict-cta__copy">
          <span className="hud-conflict-cta__label">
            {mapLoading
              ? "Loading map data…"
              : mapActive
                ? "Hide from map"
                : "Show on map"}
          </span>
          <span className="hud-conflict-cta__hint">
            Frontline, events &amp; region focus
          </span>
        </span>
        <span
          className={`hud-conflict-cta__indicator ${mapActive ? "hud-conflict-cta__indicator--on" : ""}`}
          aria-hidden
        />
      </button>

      {mapError ? <p className="hud-warn hud-warn--inline">{mapError}</p> : null}
      {mapActive && mapAttribution ? (
        <p className="entity-detail__conflict-source">{mapAttribution}</p>
      ) : null}

      {mapActive ? (
        <div className="entity-detail__conflict-news">
          <p className="entity-detail__conflict-news-title">Latest reports</p>
          {newsLoading ? (
            <p className="hud-muted hud-muted--tight">Fetching headlines…</p>
          ) : newsItems.length === 0 ? (
            <p className="hud-muted hud-muted--tight">No recent reports found.</p>
          ) : (
            <ul className="entity-detail__conflict-news-list">
              {newsItems.map((item) => (
                <li key={item.url}>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="entity-detail__conflict-news-link"
                  >
                    {item.title}
                  </a>
                  {item.date ? (
                    <span className="entity-detail__conflict-news-date">
                      {item.date}
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}

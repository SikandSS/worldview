"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getConflictMeta } from "@/data/conflictMeta";
import {
  emptyConflictLayers,
  isUkraineTheater,
  type AcledApiResponse,
  type ConflictMapLayers,
  type ConflictNewsItem,
  type ConflictNewsResponse,
  type DeepStateLayerPayload,
} from "@/lib/conflicts";
import { CONFLICT_MAP_POLL_MS } from "@/lib/pollIntervals";

export type ConflictMapCountryScope = {
  conflictId: string;
  isoA2: string | null;
} | null;

function dedupeEvents(
  countryEvents: ConflictMapLayers["countryEvents"],
  globalEvents: ConflictMapLayers["globalEvents"],
) {
  const seen = new Set<string>();
  const merged = [...countryEvents, ...globalEvents];
  return merged.filter((e) => {
    if (seen.has(e.id)) {
      return false;
    }
    seen.add(e.id);
    return true;
  });
}

export function useConflictMapLayers(
  countryScope: ConflictMapCountryScope,
  globalScope: boolean,
) {
  const [layers, setLayers] = useState<ConflictMapLayers>(emptyConflictLayers());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attribution, setAttribution] = useState<string | null>(null);
  const [newsItems, setNewsItems] = useState<ConflictNewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [eventCount, setEventCount] = useState(0);

  const active = Boolean(countryScope) || globalScope;

  const refresh = useCallback(async () => {
    if (!countryScope && !globalScope) {
      setLayers(emptyConflictLayers());
      setError(null);
      setAttribution(null);
      setEventCount(0);
      return;
    }

    setLoading(true);
    setError(null);

    const meta = countryScope ? getConflictMeta(countryScope.conflictId) : null;
    const bbox = meta?.bbox ?? null;
    const showDeepState =
      Boolean(countryScope) &&
      (isUkraineTheater(countryScope?.isoA2 ?? null) ||
        meta?.theater === "ukraine");

    let deepState: DeepStateLayerPayload | null = null;
    let countryEvents: ConflictMapLayers["countryEvents"] = [];
    let globalEvents: ConflictMapLayers["globalEvents"] = [];
    const errors: string[] = [];

    try {
      const tasks: Promise<void>[] = [];

      if (showDeepState) {
        tasks.push(
          fetch("/api/conflicts/deepstate")
            .then((r) => r.json() as Promise<DeepStateLayerPayload>)
            .then((data) => {
              deepState = data;
              if (data.error) {
                errors.push(data.error);
              }
              if (data.updatedAt) {
                const when = new Date(data.updatedAt).toLocaleString();
                setAttribution(`Updated ${when} · ${data.attribution}`);
              } else {
                setAttribution(data.attribution);
              }
            }),
        );
      } else {
        setAttribution(null);
      }

      if (countryScope) {
        tasks.push(
          fetch(
            `/api/conflicts/acled?conflictId=${encodeURIComponent(countryScope.conflictId)}&days=30`,
          )
            .then((r) => r.json() as Promise<AcledApiResponse>)
            .then((data) => {
              countryEvents = data.events;
              if (data.error) {
                errors.push(data.error);
              }
            }),
        );
      }

      if (globalScope) {
        tasks.push(
          fetch("/api/conflicts/acled?global=true&days=14")
            .then((r) => r.json() as Promise<AcledApiResponse>)
            .then((data) => {
              globalEvents = data.events;
              if (data.error) {
                errors.push(data.error);
              }
            }),
        );
      }

      await Promise.all(tasks);

      const merged = dedupeEvents(countryEvents, globalEvents);
      setEventCount(merged.length);
      setLayers({
        bbox: countryScope ? bbox : null,
        deepState: showDeepState ? deepState : null,
        countryEvents,
        globalEvents,
      });
      setError(errors.length ? errors[0] : null);
    } catch {
      setError("Could not load conflict map data");
      setLayers(emptyConflictLayers());
    } finally {
      setLoading(false);
    }
  }, [countryScope, globalScope]);

  useEffect(() => {
    if (!active) {
      setLayers(emptyConflictLayers());
      setError(null);
      setAttribution(null);
      setEventCount(0);
      return;
    }

    void refresh();
    const id = window.setInterval(() => {
      void refresh();
    }, CONFLICT_MAP_POLL_MS);

    return () => window.clearInterval(id);
  }, [active, refresh]);

  useEffect(() => {
    if (!countryScope) {
      setNewsItems([]);
      return;
    }

    let cancelled = false;
    setNewsLoading(true);

    void fetch(
      `/api/conflicts/news?conflictId=${encodeURIComponent(countryScope.conflictId)}`,
    )
      .then((r) => r.json() as Promise<ConflictNewsResponse>)
      .then((data) => {
        if (!cancelled) {
          setNewsItems(data.items);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setNewsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [countryScope]);

  const mapActiveForCountry = useMemo(
    () => Boolean(countryScope),
    [countryScope],
  );

  return {
    layers,
    loading,
    error,
    attribution,
    newsItems,
    newsLoading,
    eventCount,
    mapActiveForCountry,
    refresh,
    hasDeepState: Boolean(layers.deepState?.frontline || layers.deepState?.occupied),
    hasEvents: eventCount > 0,
  };
}

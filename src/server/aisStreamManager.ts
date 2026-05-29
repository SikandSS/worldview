import WebSocket from "ws";
import {
  headingFromReport,
  navigationalStatusLabel,
  sogToKnots,
  type VesselState,
} from "@/lib/aisstream";

const WS_URL = "wss://stream.aisstream.io/v0/stream";
const STALE_MS = 45 * 60 * 1000;
const IDLE_DISCONNECT_MS = 3 * 60 * 1000;
const PRUNE_INTERVAL_MS = 60 * 1000;
/** Avoid rapid reconnect loops if the stream drops (AISStream throttles concurrent connections) */
const MIN_RECONNECT_MS = 60_000;

type AisMessage = {
  MessageType?: string;
  MetaData?: {
    MMSI?: number;
    ShipName?: string;
    latitude?: number;
    longitude?: number;
  };
  Message?: {
    PositionReport?: {
      UserID?: number;
      Latitude?: number;
      Longitude?: number;
      Cog?: number;
      Sog?: number;
      TrueHeading?: number;
      NavigationalStatus?: number;
    };
    ShipStaticData?: {
      UserID?: number;
      Name?: string;
      Type?: number;
      Destination?: string;
    };
  };
  error?: string;
};

type ManagerState = {
  vessels: Map<string, VesselState>;
  ws: WebSocket | null;
  connecting: boolean;
  connected: boolean;
  lastClientPing: number;
  lastConnectAttempt: number;
  error: string | null;
  pruneTimer: ReturnType<typeof setInterval> | null;
};

const globalStore = globalThis as typeof globalThis & {
  __aisStreamManager?: ManagerState;
};

function getState(): ManagerState {
  if (!globalStore.__aisStreamManager) {
    globalStore.__aisStreamManager = {
      vessels: new Map(),
      ws: null,
      connecting: false,
      connected: false,
      lastClientPing: 0,
      lastConnectAttempt: 0,
      error: null,
      pruneTimer: null,
    };
  }
  return globalStore.__aisStreamManager;
}

function mmsiKey(value: number | string | undefined): string | null {
  if (value === undefined || value === null) {
    return null;
  }
  return String(value);
}

function upsertVessel(partial: Partial<VesselState> & { mmsi: string }): void {
  const state = getState();
  const existing = state.vessels.get(partial.mmsi);

  const hasPosition =
    partial.latitude !== undefined && partial.longitude !== undefined;
  if (!hasPosition && !existing) {
    return;
  }

  const merged: VesselState = {
    mmsi: partial.mmsi,
    name: partial.name ?? existing?.name ?? null,
    latitude: hasPosition
      ? partial.latitude!
      : (existing?.latitude ?? 0),
    longitude: hasPosition
      ? partial.longitude!
      : (existing?.longitude ?? 0),
    courseDeg: partial.courseDeg ?? existing?.courseDeg ?? null,
    speedKnots: partial.speedKnots ?? existing?.speedKnots ?? null,
    shipType: partial.shipType ?? existing?.shipType ?? null,
    destination: partial.destination ?? existing?.destination ?? null,
    navigationalStatus:
      partial.navigationalStatus ?? existing?.navigationalStatus ?? null,
    updatedAt: Date.now(),
  };

  state.vessels.set(partial.mmsi, merged);
}

function handleMessage(raw: string): void {
  const state = getState();
  let message: AisMessage;
  try {
    message = JSON.parse(raw) as AisMessage;
  } catch {
    return;
  }

  if (message.error) {
    state.error = message.error;
    return;
  }

  const meta = message.MetaData;
  const mmsi =
    mmsiKey(meta?.MMSI) ??
    mmsiKey(message.Message?.PositionReport?.UserID) ??
    mmsiKey(message.Message?.ShipStaticData?.UserID);

  if (!mmsi) {
    return;
  }

  if (message.MessageType === "PositionReport") {
    const report = message.Message?.PositionReport;
    if (!report) {
      return;
    }

    const lat = report.Latitude ?? meta?.latitude;
    const lon = report.Longitude ?? meta?.longitude;
    if (lat == null || lon == null) {
      return;
    }

    upsertVessel({
      mmsi,
      name: meta?.ShipName?.trim() || undefined,
      latitude: lat,
      longitude: lon,
      courseDeg: headingFromReport(report.TrueHeading, report.Cog),
      speedKnots: sogToKnots(report.Sog),
      navigationalStatus: navigationalStatusLabel(report.NavigationalStatus),
    });
    return;
  }

  if (message.MessageType === "ShipStaticData") {
    const staticData = message.Message?.ShipStaticData;
    if (!staticData) {
      return;
    }

    const patch: Partial<VesselState> & { mmsi: string } = {
      mmsi,
      name: staticData.Name?.trim() || meta?.ShipName?.trim() || undefined,
      shipType: staticData.Type != null ? String(staticData.Type) : undefined,
      destination: staticData.Destination?.trim() || undefined,
    };
    if (meta?.latitude != null && meta?.longitude != null) {
      patch.latitude = meta.latitude;
      patch.longitude = meta.longitude;
    }
    upsertVessel(patch);
  }
}

function pruneStale(): void {
  const state = getState();
  const cutoff = Date.now() - STALE_MS;
  for (const [mmsi, vessel] of state.vessels) {
    if (vessel.updatedAt < cutoff) {
      state.vessels.delete(mmsi);
    }
  }
}

function disconnect(): void {
  const state = getState();
  if (state.pruneTimer) {
    clearInterval(state.pruneTimer);
    state.pruneTimer = null;
  }
  if (state.ws) {
    state.ws.removeAllListeners();
    state.ws.close();
    state.ws = null;
  }
  state.connecting = false;
  state.connected = false;
}

function connect(apiKey: string): void {
  const state = getState();
  if (state.connecting || state.ws) {
    return;
  }

  const sinceAttempt = Date.now() - state.lastConnectAttempt;
  if (state.lastConnectAttempt > 0 && sinceAttempt < MIN_RECONNECT_MS) {
    return;
  }

  state.lastConnectAttempt = Date.now();
  state.connecting = true;
  state.error = null;

  const ws = new WebSocket(WS_URL);

  ws.on("open", () => {
    state.connecting = false;
    state.connected = true;
    ws.send(
      JSON.stringify({
        APIKey: apiKey,
        BoundingBoxes: [[[-90, -180], [90, 180]]],
        FilterMessageTypes: ["PositionReport", "ShipStaticData"],
      }),
    );
  });

  ws.on("message", (data) => {
    handleMessage(data.toString());
  });

  ws.on("error", () => {
    state.error = "AISStream connection error";
    state.connected = false;
  });

  ws.on("close", () => {
    state.ws = null;
    state.connecting = false;
    state.connected = false;
  });

  state.ws = ws;

  if (!state.pruneTimer) {
    state.pruneTimer = setInterval(() => {
      pruneStale();
      const s = getState();
      if (
        s.lastClientPing > 0 &&
        Date.now() - s.lastClientPing > IDLE_DISCONNECT_MS
      ) {
        disconnect();
      }
    }, PRUNE_INTERVAL_MS);
  }
}

export function touchAisStreamClient(): void {
  getState().lastClientPing = Date.now();
}

export async function ensureAisStreamRunning(): Promise<void> {
  const apiKey = process.env.AISSTREAM_API_KEY;
  if (!apiKey) {
    getState().error =
      "Missing AISSTREAM_API_KEY. Sign in at aisstream.io and add the key to .env.local";
    return;
  }

  touchAisStreamClient();
  connect(apiKey);
}

export function getAisStreamSnapshot(): {
  vessels: VesselState[];
  connected: boolean;
  error: string | null;
} {
  const state = getState();
  return {
    vessels: Array.from(state.vessels.values()),
    connected: state.connected,
    error: state.error,
  };
}

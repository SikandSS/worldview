export type ViewMode = "cinematic" | "gis";

export const VIEW_MODE_STORAGE_KEY = "worldview-view-mode";

export function loadViewMode(): ViewMode {
  if (typeof window === "undefined") {
    return "cinematic";
  }

  const stored = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
  return stored === "gis" ? "gis" : "cinematic";
}

export function saveViewMode(mode: ViewMode): void {
  window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
}

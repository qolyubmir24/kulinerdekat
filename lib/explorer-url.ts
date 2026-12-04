// State layar jelajah ↔ URL (PRD F2–F3, DESIGN §4.3).
// Dipisah dari komponen agar bisa diuji tanpa DOM.
import { isCategorySlug, type CategorySlug } from "@/lib/categories";
import {
  DEFAULT_RADIUS_M,
  MAP_CENTER,
  MAX_RADIUS_M,
  MIN_RADIUS_M,
} from "@/lib/config";

export interface ExplorerState {
  origin: { lat: number; lng: number };
  radius: number;
  categories: CategorySlug[];
  openOnly: boolean;
  query?: string;
}

export function explorerParamsFromRecord(
  record: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const key of [
    "lat",
    "lng",
    "radius",
    "categories",
    "open",
    "q",
    "locate",
  ]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) params.set(key, value);
  }
  return params;
}

export const DEFAULT_EXPLORER_STATE: ExplorerState = {
  origin: { lat: MAP_CENTER.lat, lng: MAP_CENTER.lng },
  radius: DEFAULT_RADIUS_M,
  categories: [],
  openOnly: false,
};

function parseCoordinate(
  value: string | null,
  min: number,
  max: number,
): number | null {
  if (value === null || value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return null;
  return parsed;
}

export function parseExplorerParams(params: URLSearchParams): ExplorerState {
  const lat = parseCoordinate(params.get("lat"), -90, 90);
  const lng = parseCoordinate(params.get("lng"), -180, 180);
  const origin =
    lat !== null && lng !== null
      ? { lat, lng }
      : { ...DEFAULT_EXPLORER_STATE.origin };

  const radiusRaw = Number(params.get("radius"));
  const radius =
    Number.isInteger(radiusRaw) &&
    radiusRaw >= MIN_RADIUS_M &&
    radiusRaw <= MAX_RADIUS_M
      ? radiusRaw
      : DEFAULT_RADIUS_M;

  const categories = Array.from(
    new Set(
      (params.get("categories") ?? "")
        .split(",")
        .map((item) => item.trim())
        .filter(isCategorySlug),
    ),
  );

  const openOnly = ["1", "true"].includes(params.get("open") ?? "");

  const query = (params.get("q") ?? "").trim().slice(0, 100);
  return {
    origin,
    radius,
    categories,
    openOnly,
    ...(query.length >= 2 ? { query } : {}),
  };
}

export function serializeExplorerParams(state: ExplorerState): string {
  const params = new URLSearchParams();
  params.set("lat", state.origin.lat.toFixed(5));
  params.set("lng", state.origin.lng.toFixed(5));
  params.set("radius", String(state.radius));
  if (state.categories.length > 0) {
    params.set("categories", state.categories.join(","));
  }
  if (state.openOnly) params.set("open", "1");
  if (state.query) params.set("q", state.query);
  return params.toString();
}

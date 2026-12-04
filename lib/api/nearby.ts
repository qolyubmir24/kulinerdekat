// Kontrak data + fetcher `/api/v1/places/nearby` — API.md §3.1.
import type { CategorySlug } from "@/lib/categories";
import { MAX_RADIUS_M } from "@/lib/config";
import type { NearbyQuery } from "@/lib/validation/places";

export interface NearbyPlace {
  id: string;
  name: string;
  category: { slug: CategorySlug; label: string };
  address: string | null;
  lat: number;
  lng: number;
  distance_m: number;
  rating: { avg: number; count: number };
  is_open_now: boolean | null;
  price_level: number | null;
  thumbnail: null;
}

export interface NearbyMeta {
  request_id: string;
  took_ms: number;
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
  radius_m: number;
  origin: { lat: number; lng: number };
}

export interface NearbyResponse {
  data: NearbyPlace[];
  meta: NearbyMeta;
}

/** Baris RPC `nearby_places` (types/database.ts). */
export interface NearbyPlaceRow {
  id: string;
  name: string;
  category_slug: string;
  category_label: string;
  address: string | null;
  lat: number;
  lng: number;
  distance_m: number;
  rating_avg: number;
  rating_count: number;
  hours_raw: string | null;
  is_open_now: boolean | null;
  price_level: number | null;
}

/** Bentuk baris database → DTO API (tanpa membocorkan kolom internal). */
export function mapNearbyRow(row: NearbyPlaceRow): NearbyPlace {
  return {
    id: row.id,
    name: row.name,
    category: {
      slug: row.category_slug as CategorySlug,
      label: row.category_label,
    },
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    distance_m: Math.round(row.distance_m),
    rating: { avg: Number(row.rating_avg), count: row.rating_count },
    is_open_now: row.is_open_now,
    price_level: row.price_level,
    thumbnail: null,
  };
}

export function buildNearbyQuery(query: NearbyQuery): string {
  const params = new URLSearchParams({
    lat: String(query.lat),
    lng: String(query.lng),
    radius: String(query.radius),
    open_only: query.open_only ? "true" : "false",
    limit: String(query.limit),
    offset: String(query.offset),
  });
  if (query.categories.length > 0) {
    params.set("categories", query.categories.join(","));
  }
  return params.toString();
}

export class NearbyApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly requestId?: string,
  ) {
    super(message);
    this.name = "NearbyApiError";
  }
}

export async function fetchNearby(
  query: NearbyQuery,
  signal?: AbortSignal,
): Promise<NearbyResponse> {
  const response = await fetch(
    `/api/v1/places/nearby?${buildNearbyQuery(query)}`,
    {
      signal,
      headers: { Accept: "application/json" },
    },
  );

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { code?: string; message?: string };
      meta?: { request_id?: string };
    } | null;
    throw new NearbyApiError(
      payload?.error?.message ?? "Gagal memuat tempat terdekat.",
      payload?.error?.code,
      payload?.meta?.request_id,
    );
  }

  return (await response.json()) as NearbyResponse;
}

export async function fetchNearbyWithAutoRadius(
  query: NearbyQuery,
  signal?: AbortSignal,
): Promise<NearbyResponse> {
  const result = await fetchNearby(query, signal);
  if (result.meta.total >= 5 || query.radius >= MAX_RADIUS_M) return result;
  return fetchNearbyWithAutoRadius(
    { ...query, radius: Math.min(query.radius * 2, MAX_RADIUS_M) },
    signal,
  );
}

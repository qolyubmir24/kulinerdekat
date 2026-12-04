// Kontrak data pencarian `/api/v1/places` — API.md §3.2.
import { NearbyApiError, type NearbyPlace } from "@/lib/api/nearby";
import type { CategorySlug } from "@/lib/categories";
import type { PlaceSearchQuery } from "@/lib/validation/places";

/** Hasil pencarian sama dengan kartu nearby, tanpa jarak (tidak ada origin). */
export type SearchPlace = Omit<NearbyPlace, "distance_m" | "thumbnail">;

export interface SearchPlaceRow {
  id: string;
  name: string;
  category_slug: string;
  category_label: string;
  address: string | null;
  lat: number;
  lng: number;
  rating_avg: number;
  rating_count: number;
  hours_raw: string | null;
  is_open_now: boolean | null;
  price_level: number | null;
  total_count: number;
}

export interface SearchMeta {
  request_id: string;
  took_ms: number;
  total: number;
  limit: number;
  offset: number;
  has_more: boolean;
}

export interface SearchResponse {
  data: SearchPlace[];
  meta: SearchMeta;
}

export function mapSearchRow(row: SearchPlaceRow): SearchPlace {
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
    rating: { avg: Number(row.rating_avg), count: row.rating_count },
    is_open_now: row.is_open_now,
    price_level: row.price_level,
  };
}

export function buildSearchQuery(query: PlaceSearchQuery): string {
  const params = new URLSearchParams({
    sort: query.sort,
    limit: String(query.limit),
    offset: String(query.offset),
  });
  if (query.q) params.set("q", query.q);
  if (query.open_only) params.set("open_only", "true");
  if (query.bbox) {
    const { minLng, minLat, maxLng, maxLat } = query.bbox;
    params.set("bbox", `${minLng},${minLat},${maxLng},${maxLat}`);
  }
  if (query.categories.length > 0) {
    params.set("categories", query.categories.join(","));
  }
  return params.toString();
}

export async function fetchPlaceSearch(
  query: PlaceSearchQuery,
  signal?: AbortSignal,
): Promise<SearchResponse> {
  const response = await fetch(`/api/v1/places?${buildSearchQuery(query)}`, {
    signal,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new NearbyApiError(
      payload?.error?.message ?? "Pencarian belum bisa dimuat.",
      payload?.error?.code,
      payload?.meta?.request_id,
    );
  }
  return (await response.json()) as SearchResponse;
}

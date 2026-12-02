// Kontrak data detail tempat — API.md §3.3, PRD F5.
import { z } from "zod";

import type { CategorySlug } from "@/lib/categories";
import { CATEGORY_LABELS } from "@/lib/categories";
import type { PlaceHours } from "@/lib/hours/schedule";

export interface PlaceDetail {
  id: string;
  name: string;
  category: { slug: CategorySlug; label: string };
  address: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  website: string | null;
  hours: PlaceHours | null;
  is_open_now: boolean | null;
  rating: { avg: number; count: number };
  price_level: number | null;
  source: { name: string; id: string };
  distance_m: number | null;
  is_favorite: boolean;
  created_at: string;
}

export interface PlaceDetailRow {
  id: string;
  name: string;
  category_slug: string;
  address: string | null;
  lat: number;
  lng: number;
  phone: string | null;
  website: string | null;
  hours: unknown;
  hours_raw: string | null;
  rating_avg: number;
  rating_count: number;
  price_level: number | null;
  source: string;
  source_id: string;
  created_at: string;
  categories: { label: string } | { label: string }[] | null;
}

const hoursRuleSchema = z.object({
  days: z.array(z.number().int().min(1).max(7)).min(1),
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
});

const placeHoursSchema = z.object({
  raw: z.string(),
  rules: z.array(hoursRuleSchema),
});

/** Validasi defensif jsonb dari DB; bentuk tak dikenal → null (UI "tidak ada jadwal"). */
export function parsePlaceHours(value: unknown): PlaceHours | null {
  const parsed = placeHoursSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function resolveCategoryLabel(row: PlaceDetailRow): string {
  if (Array.isArray(row.categories)) {
    return row.categories[0]?.label ?? "";
  }
  if (row.categories?.label) return row.categories.label;
  return CATEGORY_LABELS[row.category_slug as CategorySlug] ?? row.category_slug;
}

export interface MapPlaceDetailOptions {
  isOpenNow: boolean | null;
  distanceM: number | null;
  isFavorite: boolean;
}

export function mapPlaceDetailRow(
  row: PlaceDetailRow,
  options: MapPlaceDetailOptions
): PlaceDetail {
  return {
    id: row.id,
    name: row.name,
    category: {
      slug: row.category_slug as CategorySlug,
      label: resolveCategoryLabel(row),
    },
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    phone: row.phone,
    website: row.website,
    hours: parsePlaceHours(row.hours),
    is_open_now: options.isOpenNow,
    rating: { avg: Number(row.rating_avg), count: row.rating_count },
    price_level: row.price_level,
    source: { name: row.source, id: row.source_id },
    distance_m:
      options.distanceM === null ? null : Math.round(options.distanceM),
    is_favorite: options.isFavorite,
    created_at: row.created_at,
  };
}

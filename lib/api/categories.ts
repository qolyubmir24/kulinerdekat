// Kontrak data + fetcher `/api/v1/categories` — API.md §3.7.
import type { CategorySlug } from "@/lib/categories";

export interface CategoryDto {
  slug: CategorySlug;
  label: string;
  icon: string;
  color: string;
  place_count: number;
}

export interface CategoriesResponse {
  data: CategoryDto[];
  meta: { request_id: string; total: number; took_ms?: number };
}

export interface CategoryRow {
  slug: string;
  label: string;
  icon: string;
  color: string;
  sort_order: number;
  place_count: number;
}

export function mapCategoryRow(row: CategoryRow): CategoryDto {
  return {
    slug: row.slug as CategorySlug,
    label: row.label,
    icon: row.icon,
    color: row.color,
    place_count: Number(row.place_count),
  };
}

export async function fetchCategories(
  signal?: AbortSignal
): Promise<CategoriesResponse> {
  const response = await fetch("/api/v1/categories", {
    signal,
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("Gagal memuat kategori.");
  }

  return (await response.json()) as CategoriesResponse;
}

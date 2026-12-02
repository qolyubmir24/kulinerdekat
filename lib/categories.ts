// Kategori kuliner — DATABASE.md §4.1. Dipakai client & server, tanpa dependensi
// Node agar aman diimpor komponen `"use client"`.
export const CATEGORY_SLUGS = [
  "restoran",
  "kafe",
  "cepat_saji",
  "warung",
  "toko_kue",
  "food_court",
  "lainnya",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORY_LABELS: Record<CategorySlug, string> = {
  restoran: "Restoran",
  kafe: "Kafe",
  cepat_saji: "Cepat Saji",
  warung: "Warung",
  toko_kue: "Toko Kue",
  food_court: "Food Court",
  lainnya: "Lainnya",
};

/**
 * Warna pin peta per kategori — token di `app/globals.css` (@theme) dan
 * DESIGN.md §2.1. Jangan menulis hex di komponen.
 */
export const CATEGORY_MARKER_COLORS: Record<CategorySlug, string> = {
  restoran: "var(--color-cat-restoran)",
  kafe: "var(--color-cat-kafe)",
  cepat_saji: "var(--color-cat-cepat-saji)",
  warung: "var(--color-cat-warung)",
  toko_kue: "var(--color-cat-toko-kue)",
  food_court: "var(--color-cat-food-court)",
  lainnya: "var(--color-cat-lainnya)",
};

export function isCategorySlug(value: string): value is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}

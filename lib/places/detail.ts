// Query detail tempat dipakai RSC halaman /place/[id] dan route GET /places/{id}
// (API.md §3.3). Dipisah agar keduanya memakai mapping yang sama.
import {
  mapPlaceDetailRow,
  type PlaceDetail,
  type PlaceDetailRow,
} from "@/lib/api/place-detail";
import type { getVerifiedAccount } from "@/lib/auth/account";
import { hasFavorite } from "@/lib/favorites/favorites";
import { haversineMeters } from "@/lib/geo/distance";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export interface PlaceDetailOptions {
  lat?: number;
  lng?: number;
}

const DETAIL_COLUMNS = [
  "id",
  "name",
  "category_slug",
  "address",
  "lat",
  "lng",
  "phone",
  "website",
  "hours",
  "hours_raw",
  "rating_avg",
  "rating_count",
  "price_level",
  "source",
  "source_id",
  "created_at",
  "categories(label)",
].join(",");

export async function getPlaceDetail(
  id: string,
  options: PlaceDetailOptions = {},
  account?: Awaited<ReturnType<typeof getVerifiedAccount>>,
): Promise<PlaceDetail | null> {
  const supabase = account?.supabase ?? await getSupabaseServerClient();
  const { data, error } = await supabase
    .from("places")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memuat detail tempat: ${error.message}`);
  }
  if (!data) return null;

  const row = data as unknown as PlaceDetailRow;

  // Jam buka dievaluasi di DB agar aturan lintas tengah malam & zona waktu
  // konsisten dengan daftar nearby. Kegagalan evaluasi → status tidak diketahui.
  let isOpenNow: boolean | null = null;
  if (row.hours) {
    const { data: open, error: openError } = await supabase.rpc(
      "is_open_now",
      { p_hours: row.hours as Json }
    );
    if (openError) {
      console.error("is_open_now gagal", { id, message: openError.message });
    } else {
      isOpenNow = open ?? null;
    }
  }

  const distanceM =
    options.lat !== undefined && options.lng !== undefined
      ? haversineMeters(
          { lat: options.lat, lng: options.lng },
          { lat: row.lat, lng: row.lng }
        )
      : null;

  return mapPlaceDetailRow(row, {
    isOpenNow,
    distanceM,
    isFavorite: account ? await hasFavorite(account.supabase, account.id, id) : false,
  });
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";

import { CATEGORY_LABELS, isCategorySlug } from "@/lib/categories";
import type { favoritesQuerySchema } from "@/lib/validation/favorites";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;
type Query = z.infer<typeof favoritesQuerySchema>;

export async function listFavorites(
  client: Client,
  userId: string,
  query: Query,
) {
  const list = client
    .from("favorites")
    .select(
      "created_at, place:places!inner(id, name, category_slug, lat, lng, rating_avg, rating_count)",
      { count: "exact" },
    )
    .eq("user_id", userId)
    .eq("place.is_active", true);
  if (query.place_ids) list.in("place_id", query.place_ids);
  const { data, error, count } = await list
    .order("created_at", { ascending: false })
    .order("place_id")
    .range(query.offset, query.offset + query.limit - 1);
  if (error) throw error;

  return {
    data: data.map(({ created_at, place }) => ({
      created_at: new Date(created_at).toISOString(),
      place: {
        id: place.id,
        name: place.name,
        lat: place.lat,
        lng: place.lng,
        category: {
          slug: place.category_slug,
          label: isCategorySlug(place.category_slug)
            ? CATEGORY_LABELS[place.category_slug]
            : place.category_slug,
        },
        rating: { avg: Number(place.rating_avg), count: place.rating_count },
      },
    })),
    total: count ?? 0,
  };
}

export async function addFavorite(
  client: Client,
  userId: string,
  placeId: string,
) {
  const place = await client
    .from("places")
    .select("id")
    .eq("id", placeId)
    .eq("is_active", true)
    .maybeSingle();
  if (place.error) throw place.error;
  if (!place.data) return null;

  const inserted = await client
    .from("favorites")
    .upsert(
      { user_id: userId, place_id: placeId },
      { onConflict: "user_id,place_id", ignoreDuplicates: true },
    )
    .select("place_id, created_at")
    .maybeSingle();
  if (inserted.error) throw inserted.error;
  if (inserted.data) return { status: "created" as const, data: inserted.data };

  const existing = await client
    .from("favorites")
    .select("place_id, created_at")
    .eq("user_id", userId)
    .eq("place_id", placeId)
    .maybeSingle();
  if (existing.error) throw existing.error;
  if (!existing.data) return { status: "conflict" as const };
  return { status: "existing" as const, data: existing.data };
}

export async function removeFavorite(
  client: Client,
  userId: string,
  placeId: string,
) {
  const { data, error } = await client
    .from("favorites")
    .delete()
    .eq("user_id", userId)
    .eq("place_id", placeId)
    .select("place_id")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function hasFavorite(
  client: Client,
  userId: string,
  placeId: string,
) {
  const { data, error } = await client
    .from("favorites")
    .select("place_id")
    .eq("user_id", userId)
    .eq("place_id", placeId)
    .maybeSingle();
  if (error) throw error;
  return data !== null;
}

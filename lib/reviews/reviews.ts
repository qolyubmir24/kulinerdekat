import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";

import {
  REVIEW_RATINGS,
  type reviewBodySchema,
  type reviewQuerySchema,
} from "@/lib/validation/reviews";
import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;
const columns = "id, rating, body, created_at, updated_at";
type Row = Pick<
  Database["public"]["Tables"]["reviews"]["Row"],
  "id" | "rating" | "body" | "created_at" | "updated_at"
>;

function serializeReview(row: Row) {
  return {
    ...row,
    body: row.body ?? "",
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  };
}

export async function placeRating(client: Client, placeId: string) {
  const { data, error } = await client
    .from("places")
    .select("rating_avg,rating_count")
    .eq("id", placeId)
    .eq("is_active", true)
    .maybeSingle();
  if (error) throw error;
  return data
    ? { avg: Number(data.rating_avg), count: data.rating_count }
    : null;
}

export async function listReviews(
  client: Client,
  placeId: string,
  viewerId: string | undefined,
  { limit, offset, sort }: z.infer<typeof reviewQuerySchema>,
) {
  const place = await placeRating(client, placeId);
  if (!place) return null;

  const list = client
    .from("reviews")
    .select(`${columns}, user_id`, { count: "exact" })
    .eq("place_id", placeId);
  if (sort !== "recent")
    list.order("rating", { ascending: sort === "rating_asc" });
  const [rows, ...counts] = await Promise.all([
    list
      .order("created_at", { ascending: false })
      .order("id")
      .range(offset, offset + limit - 1),
    ...REVIEW_RATINGS.map((rating) =>
      client
        .from("reviews")
        .select("id", { head: true, count: "exact" })
        .eq("place_id", placeId)
        .eq("rating", rating),
    ),
  ]);
  const outOfRange = offset > 0 && rows.error?.code === "PGRST103";
  if (rows.error && !outOfRange) throw rows.error;
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const [index, rating] of REVIEW_RATINGS.entries()) {
    const { count, error } = counts[index];
    if (error) throw error;
    distribution[rating] = count ?? 0;
  }

  const entries = rows.data ?? [];
  const ids = [...new Set(entries.map(({ user_id }) => user_id))];
  const authors = new Map<
    string,
    { display_name: string; avatar_url: string | null }
  >();
  if (ids.length) {
    const { data, error } = await client
      .from("profiles")
      .select("id,display_name,avatar_url")
      .in("id", ids);
    if (error) throw error;
    for (const { id, ...author } of data) authors.set(id, author);
  }
  return {
    data: entries.map(({ user_id, ...row }) => ({
      ...serializeReview(row),
      author: authors.get(user_id) ?? {
        display_name: "Pengguna KulinerDekat",
        avatar_url: null,
      },
      is_mine: user_id === viewerId,
    })),
    // PostgREST can reject an offset made stale by deleted reviews.
    total: rows.count ?? (outOfRange ? place.count : 0),
    summary: { avg: place.avg, ...distribution },
  };
}

export async function getOwnReview(
  client: Client,
  userId: string,
  placeId: string,
) {
  const { data, error } = await client
    .from("reviews")
    .select(columns)
    .eq("place_id", placeId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data ? serializeReview(data) : null;
}

export async function saveReview(
  client: Client,
  userId: string,
  placeId: string,
  review: z.infer<typeof reviewBodySchema>,
) {
  const inserted = await client
    .from("reviews")
    .insert({ user_id: userId, place_id: placeId, ...review })
    .select(columns)
    .single();
  if (!inserted.error)
    return { status: 201 as const, data: serializeReview(inserted.data) };
  if (inserted.error.code !== "23505") throw inserted.error;

  const updated = await client
    .from("reviews")
    .update(review)
    .eq("place_id", placeId)
    .eq("user_id", userId)
    .select(columns)
    .maybeSingle();
  if (updated.error) throw updated.error;
  return updated.data
    ? { status: 200 as const, data: serializeReview(updated.data) }
    : null;
}

export async function deleteReview(client: Client, userId: string, id: string) {
  const { data, error } = await client
    .from("reviews")
    .delete()
    .eq("id", id)
    .eq("user_id", userId)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

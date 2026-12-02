import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database";

type Client = SupabaseClient<Database>;

export async function readProfile(supabase: Client, id: string) {
  const [profile, reviews, favorites] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, avatar_url, created_at")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("reviews")
      .select("id", { count: "exact", head: true })
      .eq("user_id", id),
    supabase
      .from("favorites")
      .select("place_id", { count: "exact", head: true })
      .eq("user_id", id),
  ]);
  if (profile.error) throw profile.error;
  if (!profile.data) return null;
  if (reviews.error || favorites.error) throw reviews.error ?? favorites.error;

  return {
    ...profile.data,
    created_at: new Date(profile.data.created_at).toISOString(),
    review_count: reviews.count ?? 0,
    favorite_count: favorites.count ?? 0,
  };
}

export async function updateProfileName(
  supabase: Client,
  id: string,
  name: string,
) {
  const { data, error } = await supabase
    .from("profiles")
    .update({ display_name: name, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id, display_name")
    .maybeSingle();
  if (error) throw error;
  return data;
}

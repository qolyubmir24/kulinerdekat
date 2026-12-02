import { cookies } from "next/headers";

import { hasSupabaseSession } from "@/lib/supabase/auth-cookies";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function getAccountName(): Promise<string | null> {
  const cookieStore = await cookies();
  if (!hasSupabaseSession(cookieStore.getAll())) return null;

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", data.claims.sub)
    .maybeSingle();
  return (
    profile?.display_name.trim() ||
    data.claims.email?.split("@")[0] ||
    "Akun saya"
  );
}

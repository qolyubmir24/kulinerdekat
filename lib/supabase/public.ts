import { createClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv } from "@/lib/config";
import type { Database } from "@/types/database";

export function getSupabasePublicClient() {
  const env = getSupabasePublicEnv();
  return createClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

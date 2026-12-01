// Client Supabase dengan service_role — HANYA di server (AGENTS.md §5.2, §10.2).
// Dipakai skrip/ingest & RPC analysis (run_analysis). JANGAN dipanggil dari
// komponen "use client" atau route yang mengembalikan key ke browser.
import { createClient } from "@supabase/supabase-js";
import { getEnv } from "@/lib/config";

export function getSupabaseAdminClient() {
  const env = getEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

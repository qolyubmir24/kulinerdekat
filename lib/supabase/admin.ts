// Client Supabase dengan service_role — HANYA di server (AGENTS.md §5.2, §10.2).
// Dipakai skrip/ingest & RPC analysis (run_analysis). JANGAN dipanggil dari
// komponen "use client" atau route yang mengembalikan key ke browser.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export function getSupabaseAdminClient(url: string, serviceRoleKey: string) {
  return createClient<Database>(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

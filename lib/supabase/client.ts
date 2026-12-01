// Client Supabase untuk komponen `"use client"` (TECH_STACK §3.4).
// Hanya anon key; RLS membatasi akses. JANGAN pakai service_role di sini.
import { createBrowserClient } from "@supabase/ssr";

let _supabase: ReturnType<typeof createBrowserClient> | null = null;

export function getSupabaseBrowserClient() {
  if (_supabase) return _supabase;
  _supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
  return _supabase;
}

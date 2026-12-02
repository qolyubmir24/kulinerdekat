// Client Supabase untuk komponen `"use client"` (TECH_STACK §3.4).
// Hanya anon key; RLS membatasi akses. JANGAN pakai service_role di sini.
import { createBrowserClient } from "@supabase/ssr";

import { authCookieOptions } from "@/lib/supabase/auth-cookies";
import type { Database } from "@/types/database";

export function getSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Konfigurasi publik Supabase belum diisi.");

  return createBrowserClient<Database>(url, key, {
    cookieOptions: authCookieOptions,
  });
}

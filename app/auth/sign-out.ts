"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { hasSupabaseSession } from "@/lib/supabase/auth-cookies";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function signOut(): Promise<string> {
  try {
    const cookieStore = await cookies();
    if (hasSupabaseSession(cookieStore.getAll())) {
      const supabase = await getSupabaseServerClient();
      const { error } = await supabase.auth.signOut({ scope: "local" });
      // Supabase menghapus cookie lokal walau server Auth tidak bisa dijangkau.
      if (error && hasSupabaseSession(cookieStore.getAll())) {
        return "Belum bisa keluar. Coba lagi.";
      }
    }
  } catch {
    return "Belum bisa keluar. Coba lagi.";
  }

  redirect("/");
}

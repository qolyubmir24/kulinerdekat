// Client Supabase untuk RSC & route handler (sesi pengguna, TECH_STACK §3.4).
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getEnv } from "@/lib/config";

export async function getSupabaseServerClient() {
  // env dibaca lazy agar dev server tetap jalan sebelum .env.local diisi
  const env = getEnv();
  const cookieStore = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options as CookieOptions)
          );
        } catch {
          // dilempar dari RSC = halaman statis; aman diabaikan
        }
      },
    },
  });
}

// Client Supabase per request untuk RSC, Server Action, dan Route Handler.
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getSupabasePublicEnv } from "@/lib/config";
import { authCookieOptions } from "@/lib/supabase/auth-cookies";
import type { Database } from "@/types/database";

export async function getSupabaseServerClient() {
  const env = getSupabasePublicEnv();
  const cookieStore = await cookies();
  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: authCookieOptions,
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch (error) {
            // Server Components memakai cookie yang sudah diperbarui middleware.
            if (
              !(error instanceof Error) ||
              !error.message.startsWith(
                "Cookies can only be modified in a Server Action or Route Handler.",
              )
            )
              throw error;
          }
        },
      },
    },
  );
}

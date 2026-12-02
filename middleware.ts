import {
  createServerClient,
  isChunkLike,
  type SetAllCookies,
} from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabasePublicEnv } from "@/lib/config";
import { authCookieOptions } from "@/lib/supabase/auth-cookies";
import type { Database } from "@/types/database";

export async function middleware(request: NextRequest) {
  const incoming = request.cookies.getAll();
  if (!incoming.some(({ name }) => name.startsWith("sb-")))
    return NextResponse.next();

  const env = getSupabasePublicEnv();
  const projectRef = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split(
    ".",
  )[0];
  const sessionKey = `sb-${projectRef}-auth-token`;
  if (!incoming.some(({ name }) => isChunkLike(name, sessionKey)))
    return NextResponse.next();

  const pendingCookies: Parameters<SetAllCookies>[0] = [];
  const responseHeaders = new Headers({ "Cache-Control": "private, no-store" });
  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookieOptions: authCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          for (const { name, value, options } of cookiesToSet) {
            if (options.maxAge === 0) request.cookies.delete(name);
            else request.cookies.set(name, value);
          }
          pendingCookies.push(...cookiesToSet);
          for (const [name, value] of Object.entries(headers))
            responseHeaders.set(name, value);
        },
      },
    },
  );

  // Middleware menyegarkan sesi. Otorisasi tetap dilakukan di route atau RLS.
  await supabase.auth.getClaims();

  const response = NextResponse.next({
    headers: responseHeaders,
    request: { headers: request.headers },
  });
  for (const { name, value, options } of pendingCookies)
    response.cookies.set(name, value, options);
  return response;
}

export const config = {
  matcher: ["/((?!api(?:/|$)|auth/callback(?:/|$)|_next/|.*\\.[^/]+$).*)"],
};

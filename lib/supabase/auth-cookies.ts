import { isChunkLike, type CookieOptions } from "@supabase/ssr";

export const authCookieOptions = {
  path: "/",
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} satisfies CookieOptions;

export function hasSupabaseSession(
  cookies: { name: string; value: string }[],
): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (
    !url ||
    !cookies.some(({ name, value }) => value && name.startsWith("sb-"))
  )
    return false;

  const project = new URL(url).hostname.split(".")[0];
  return cookies.some(
    ({ name, value }) =>
      Boolean(value) && isChunkLike(name, `sb-${project}-auth-token`),
  );
}

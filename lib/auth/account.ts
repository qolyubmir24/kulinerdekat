import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { authPageHref } from "@/lib/auth/redirect";
import { hasSupabaseSession } from "@/lib/supabase/auth-cookies";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function getVerifiedAccount(authorization: string | null = null) {
  const token =
    authorization === null
      ? undefined
      : /^Bearer (\S+)$/i.exec(authorization)?.[1];
  if (authorization !== null && !token) return null;
  if (!token && !hasSupabaseSession((await cookies()).getAll())) return null;

  const supabase = token
    ? getSupabasePublicClient(token)
    : await getSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims(token);
  if (error?.status && error.status >= 500) throw error;
  if (error || !data?.claims.sub) return null;
  return { supabase, id: data.claims.sub, email: data.claims.email };
}

export async function getAccountName(): Promise<string | null> {
  const account = await getVerifiedAccount().catch(() => null);
  if (!account) return null;

  const { data: profile } = await account.supabase
    .from("profiles")
    .select("display_name")
    .eq("id", account.id)
    .maybeSingle();
  return (
    profile?.display_name.trim() || account.email?.split("@")[0] || "Akun saya"
  );
}

export async function getProtectedPageAccount(next: string) {
  const account = await getVerifiedAccount().catch(() => undefined);
  if (account === null) redirect(authPageHref("/masuk", next));
  return account;
}

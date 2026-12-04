import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthDestination } from "@/components/auth/AuthDestination";
import { AuthForm } from "@/components/auth/AuthForm";
import { getVerifiedAccount } from "@/lib/auth/account";
import { authPageHref, safeNext } from "@/lib/auth/redirect";
import type { AuthMode } from "@/lib/validation/auth";

export type AuthSearch = Promise<{
  next?: string | string[];
  mode?: string;
  status?: string;
}>;
const linkClass =
  "inline-flex min-h-11 items-center rounded-sm font-semibold text-primary-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-500";
const title = { login: "Masuk", signup: "Daftar", magic: "Masuk lewat email" };

export async function AuthScreen({
  signup = false,
  searchParams,
}: {
  signup?: boolean;
  searchParams: AuthSearch;
}) {
  const search = await searchParams;
  const next = safeNext(
    typeof search.next === "string" ? search.next : undefined,
  );
  const account = await getVerifiedAccount().catch(() => null);
  if (account && !next.includes("#")) redirect(next);

  const mode: AuthMode = signup
    ? "signup"
    : search.mode === "magic"
      ? "magic"
      : "login";

  return (
    <main className="flex min-h-dvh items-center justify-center bg-surface px-4 py-8 sm:px-6">
      <div className="w-full max-w-md rounded-lg border border-border bg-bg p-5 shadow-sm sm:p-8">
        <Link href="/terdekat" className={linkClass}>
          Kembali ke peta
        </Link>
        <h1 className="font-display text-primary-700 mt-2 text-3xl font-bold tracking-tight">
          {title[mode]}
        </h1>
        {account ? (
          <AuthDestination href={next} />
        ) : (
          <>
            {mode === "magic" && (
              <p className="mt-2 text-sm text-muted">
                Minta tautan masuk jika kamu sudah memiliki akun.
              </p>
            )}
            {search.status === "tautan-tidak-valid" && (
              <p
                role="alert"
                className="mt-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
              >
                Tautan sudah kedaluwarsa atau tidak bisa dipakai. Minta tautan
                baru untuk masuk.
              </p>
            )}
            <AuthForm key={mode} next={next} mode={mode} />
            <div className="mt-4 flex flex-wrap gap-x-4 border-t border-border pt-1 text-sm">
              {mode === "login" && (
                <Link
                  className={linkClass}
                  href={authPageHref("/masuk", next, "magic")}
                >
                  Masuk dengan tautan email
                </Link>
              )}
              {mode === "magic" && (
                <Link className={linkClass} href={authPageHref("/masuk", next)}>
                  Masuk dengan kata sandi
                </Link>
              )}
              {signup ? (
                <Link className={linkClass} href={authPageHref("/masuk", next)}>
                  Sudah punya akun? Masuk
                </Link>
              ) : (
                <Link
                  className={linkClass}
                  href={authPageHref("/daftar", next)}
                >
                  Buat akun
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

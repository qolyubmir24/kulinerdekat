import type { Metadata } from "next";
import { Providers } from "@/app/providers";
import { notFound } from "next/navigation";

import { ProfileForm } from "@/components/auth/ProfileForm";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { getProtectedPageAccount } from "@/lib/auth/account";
import { formatNumber } from "@/lib/geo/format";
import { readProfile } from "@/lib/profile/profile";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const account = await getProtectedPageAccount("/profil");

  const profile =
    account &&
    (await readProfile(account.supabase, account.id).catch(() => undefined));
  if (profile === null) notFound();

  return (
    <Providers>
      <div className="min-h-dvh bg-surface">
        <SiteHeader current="/profil" />
        <main className="mx-auto max-w-xl px-4 py-8 sm:px-6 sm:py-12">
          <section
            className="rounded-lg border border-border bg-bg p-5 shadow-sm sm:p-8"
            aria-labelledby="profile-title"
          >
            <h1
              id="profile-title"
              className="font-display text-primary-700 text-2xl font-bold tracking-tight"
            >
              Profil saya
            </h1>
            {profile ? (
              <>
                <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-b border-border pb-4 text-sm">
                  <div>
                    <dt className="text-muted">Ulasan</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatNumber(profile.review_count)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted">Favorit</dt>
                    <dd className="font-semibold tabular-nums">
                      {formatNumber(profile.favorite_count)}
                    </dd>
                  </div>
                </dl>
                <ProfileForm displayName={profile.display_name} />
              </>
            ) : (
              <form action="/profil" className="mt-4">
                <p role="alert" className="text-sm text-danger">
                  Profil belum bisa dimuat.
                </p>
                <button
                  type="submit"
                  className="mt-2 min-h-11 rounded-md border border-border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary-500"
                >
                  Coba lagi
                </button>
              </form>
            )}
          </section>
        </main>
      </div>
    </Providers>
  );
}

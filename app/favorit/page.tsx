import type { Metadata } from "next";
import { Providers } from "@/app/providers";
import { redirect } from "next/navigation";

import { FavoriteList } from "@/components/places/FavoriteList";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { FAVORITES_PAGE_SIZE, favoritesHref } from "@/lib/api/favorites";
import { getProtectedPageAccount } from "@/lib/auth/account";
import { listFavorites } from "@/lib/favorites/favorites";
import { favoritesQuerySchema } from "@/lib/validation/favorites";

export const metadata: Metadata = { title: "Favorit" };

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{ offset?: string | string[] }>;
}) {
  const { offset: rawOffset } = await searchParams;
  const query = favoritesQuerySchema.safeParse({
    offset: rawOffset,
    limit: FAVORITES_PAGE_SIZE,
  });
  if (!query.success) redirect("/favorit");
  const { offset } = query.data;

  const account = await getProtectedPageAccount(favoritesHref(offset));
  const page =
    account &&
    (await listFavorites(account.supabase, account.id, query.data).catch(
      () => undefined,
    ));
  if (page && offset > 0 && offset >= page.total) {
    redirect(
      favoritesHref(
        Math.max(
          0,
          Math.floor((page.total - 1) / FAVORITES_PAGE_SIZE) *
            FAVORITES_PAGE_SIZE,
        ),
      ),
    );
  }

  return (
    <Providers>
      <div className="min-h-dvh bg-surface">
        <SiteHeader current="/favorit" />
        <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <h1 className="font-display text-primary-700 text-2xl font-bold tracking-tight sm:text-3xl">
            Favorit saya
          </h1>
          {account && page ? (
            <FavoriteList
              key={`${account.id}:${offset}`}
              accountId={account.id}
              initial={page}
              offset={offset}
            />
          ) : (
            <form
              action="/favorit"
              className="mt-5 rounded-lg border border-border bg-bg p-5"
            >
              {offset > 0 && (
                <input type="hidden" name="offset" value={offset} />
              )}
              <p role="alert" className="text-sm text-danger">
                Daftar favorit belum bisa dimuat.
              </p>
              <button
                type="submit"
                className="mt-2 min-h-11 rounded-md border border-border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary-500"
              >
                Coba lagi
              </button>
            </form>
          )}
        </main>
      </div>
    </Providers>
  );
}

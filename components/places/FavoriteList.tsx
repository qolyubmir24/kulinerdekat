"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { FavoriteRow } from "@/components/places/FavoriteRow";
import {
  changeFavorite,
  FavoriteApiError,
  favoriteListKey,
  favoriteMembership,
  FAVORITES_PAGE_SIZE,
  favoritesHref,
  fetchFavoritePage,
  type FavoritePageData,
} from "@/lib/api/favorites";
import { authPageHref } from "@/lib/auth/redirect";
import { formatNumber } from "@/lib/geo/format";

const linkClass =
  "inline-flex min-h-11 items-center rounded-md border border-border bg-bg px-3 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500";

export function FavoriteList({
  accountId,
  offset,
  initial,
}: {
  accountId: string;
  offset: number;
  initial: FavoritePageData;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const status = useRef<HTMLParagraphElement>(null);
  const listKey = favoriteListKey(accountId);
  const pageKey = [...listKey, offset] as const;
  const { data: page } = useQuery({
    queryKey: pageKey,
    queryFn: ({ signal }) => fetchFavoritePage(offset, signal),
    initialData: initial,
  });
  const previous = favoritesHref(Math.max(0, offset - FAVORITES_PAGE_SIZE));
  const remove = useMutation({
    networkMode: "always",
    onMutate: (id: string) =>
      Promise.all([
        client.cancelQueries({ queryKey: listKey }),
        client.cancelQueries(favoriteMembership(accountId, id)),
      ]),
    mutationFn: (id: string) => changeFavorite(id, false),
    onError(error) {
      if (error instanceof FavoriteApiError && error.status === 401)
        router.push(authPageHref("/masuk", favoritesHref(offset)));
    },
    async onSuccess(_data, id) {
      client.setQueriesData<string[]>(
        favoriteMembership(accountId, id),
        (ids) => ids?.filter((value) => value !== id),
      );
      client.setQueryData<FavoritePageData>(
        pageKey,
        (current) =>
          current && {
            data: current.data.filter(({ place }) => place.id !== id),
            total: Math.max(
              0,
              current.total -
                Number(current.data.some(({ place }) => place.id === id)),
            ),
          },
      );
      if (offset > 0 && page.total <= offset + 1) router.replace(previous);
      await client.invalidateQueries({ queryKey: listKey });
    },
  });

  const visible = page.data.filter(
    ({ place }) => !remove.isPending || place.id !== remove.variables,
  );
  const removing = remove.isPending && visible.length < page.data.length;
  const total = page.total - Number(removing);
  const message = remove.isError
    ? remove.error.message
    : remove.isPending
      ? "Menghapus favorit…"
      : remove.isSuccess
        ? "Dihapus dari favorit."
        : "";

  return (
    <>
      <p className="mt-2 text-sm text-muted">
        {formatNumber(total)} tempat tersimpan
      </p>
      <p
        ref={status}
        tabIndex={-1}
        role="status"
        className={`mt-2 text-sm empty:sr-only ${remove.isError ? "text-danger" : "text-muted"}`}
      >
        {message}
      </p>
      {visible.length > 0 ? (
        <ul aria-label="Tempat favorit" className="mt-5 space-y-3">
          {visible.map((item) => (
            <FavoriteRow
              key={item.place.id}
              item={item}
              disabled={remove.isPending}
              onRemove={(id) => {
                status.current?.focus({ preventScroll: true });
                remove.mutate(id);
              }}
            />
          ))}
        </ul>
      ) : !remove.isPending && total === 0 ? (
        <div className="mt-5 rounded-lg border border-border bg-bg p-5 sm:p-6">
          <h2 className="font-bold">Belum ada tempat favorit</h2>
          <p className="mt-1 text-sm text-muted">
            Tekan tombol hati pada tempat yang ingin kamu simpan.
          </p>
          <Link href="/terdekat" className={`mt-3 ${linkClass}`}>
            Jelajahi tempat makan
          </Link>
        </div>
      ) : null}
      {(offset > 0 || offset + FAVORITES_PAGE_SIZE < total) && (
        <nav aria-label="Halaman favorit" className="mt-5 flex flex-wrap gap-2">
          {offset > 0 && (
            <Link href={previous} className={linkClass}>
              Sebelumnya
            </Link>
          )}
          {offset + FAVORITES_PAGE_SIZE < total && (
            <Link
              href={favoritesHref(offset + FAVORITES_PAGE_SIZE)}
              className={linkClass}
            >
              Berikutnya
            </Link>
          )}
        </nav>
      )}
    </>
  );
}

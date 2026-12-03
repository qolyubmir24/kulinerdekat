"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { authPageHref } from "@/lib/auth/redirect";

const resultSchema = z.object({
  data: z.array(z.object({ place: z.object({ id: z.string() }) })),
});

export function FavoriteButton({
  id,
  name,
  accountId,
  next,
  batch,
  compact = false,
}: {
  id: string;
  name: string;
  accountId: string | null;
  next: string;
  batch?: string[];
  compact?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const ids = batch ?? [id];
  const favorites = useQuery({
    enabled: Boolean(accountId),
    queryKey: ["favorite-membership", accountId, ids],
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams({
        place_ids: ids.join(","),
        limit: String(ids.length),
      });
      const response = await fetch(`/api/v1/favorites?${query}`, { signal });
      if (!response.ok) throw new Error("Status favorit belum dapat dimuat.");
      return resultSchema
        .parse(await response.json())
        .data.map(({ place }) => place.id);
    },
  });
  const loginHref = authPageHref("/masuk", next);
  const matchingMembership = {
    queryKey: ["favorite-membership", accountId],
    predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
      Array.isArray(queryKey[2]) && queryKey[2].includes(id),
  };
  const toggle = useMutation({
    networkMode: "always",
    onMutate: () => queryClient.cancelQueries(matchingMembership),
    mutationFn: async (add: boolean) => {
      if (!navigator.onLine) throw new Error("Kamu sedang offline.");
      const response = await fetch(
        add ? "/api/v1/favorites" : `/api/v1/favorites/${id}`,
        {
          method: add ? "POST" : "DELETE",
          ...(add && {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ place_id: id }),
          }),
        },
      );
      if (response.status === 401) {
        router.push(loginHref);
        throw new Error("Sesi berakhir. Masuk kembali untuk mengubah favorit.");
      }
      if (!response.ok && (add || response.status !== 404))
        throw new Error("Favorit belum dapat diubah. Coba lagi.");
    },
    onSuccess(_data, add) {
      queryClient.setQueriesData<string[]>(
        matchingMembership,
        (previous) =>
          previous &&
          (add
            ? [...new Set([...previous, id])]
            : previous.filter((value) => value !== id)),
      );
    },
  });

  const className = compact
    ? "relative flex min-h-11 w-11 shrink-0 items-center justify-center border-l border-border text-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-primary-500"
    : "relative inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-4 text-sm font-semibold hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";

  if (!accountId)
    return (
      <Link
        href={loginHref}
        aria-label={`Simpan ${name} ke favorit (butuh masuk)`}
        className={className}
      >
        <Heart aria-hidden="true" size={17} />
        {!compact && "Simpan"}
      </Link>
    );

  const active = toggle.isPending
    ? toggle.variables
    : Boolean(favorites.data?.includes(id));
  const unavailable = !favorites.data && favorites.isError;
  const message =
    toggle.error?.message ??
    (unavailable
      ? "Status favorit belum dapat dimuat."
      : toggle.isSuccess
        ? active
          ? "Disimpan ke favorit."
          : "Dihapus dari favorit."
        : "");
  const label = unavailable
    ? `Coba muat ulang status favorit ${name}`
    : active
      ? `Hapus ${name} dari favorit`
      : `Simpan ${name} ke favorit`;

  return (
    <>
      <button
        type="button"
        aria-label={label}
        aria-pressed={active}
        disabled={toggle.isPending || (!favorites.data && !unavailable)}
        title={message || label}
        className={`${className} disabled:opacity-60`}
        onClick={() => {
          if (unavailable) void favorites.refetch();
          else toggle.mutate(!active);
        }}
      >
        <Heart
          aria-hidden="true"
          size={17}
          className={active ? "fill-danger text-danger" : undefined}
        />
        {!compact && (active ? "Tersimpan" : "Simpan")}
        {(toggle.isError || unavailable) && (
          <CircleAlert
            aria-hidden="true"
            size={13}
            className="absolute right-1 top-1 text-danger"
          />
        )}
      </button>
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}

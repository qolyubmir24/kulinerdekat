"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Heart } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import { useToast } from "@/components/ui/Toasts";

import {
  changeFavorite,
  FavoriteApiError,
  favoriteListKey,
  favoriteMembership,
} from "@/lib/api/favorites";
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
  const notify = useToast();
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
  const matchingMembership = favoriteMembership(accountId, id);
  const toggle = useMutation({
    networkMode: "always",
    onMutate: () => queryClient.cancelQueries(matchingMembership),
    mutationFn: (add: boolean) => changeFavorite(id, add),
    onError(error) {
      if (error instanceof FavoriteApiError && error.status === 401)
        router.push(loginHref);
      else notify(error.message);
    },
    onSuccess(_data, add) {
      notify(add ? "Disimpan ke favorit." : "Dihapus dari favorit.");
      queryClient.setQueriesData<string[]>(
        matchingMembership,
        (previous) =>
          previous &&
          (add
            ? [...new Set([...previous, id])]
            : previous.filter((value) => value !== id)),
      );
      void queryClient.invalidateQueries({
        queryKey: favoriteListKey(accountId),
      });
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
    (unavailable ? "Status favorit belum dapat dimuat." : "");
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
        {unavailable ? message : ""}
      </span>
    </>
  );
}

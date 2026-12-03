import { z } from "zod";

const favoritePageSchema = z.object({
  data: z.array(
    z.object({
      created_at: z.iso.datetime({ offset: true }),
      place: z.object({
        id: z.uuid(),
        name: z.string(),
        category: z.object({ label: z.string() }),
        rating: z.object({
          avg: z.number(),
          count: z.number().int().nonnegative(),
        }),
      }),
    }),
  ),
  meta: z.object({ total: z.number().int().nonnegative() }),
});

export type FavoritePageData = {
  data: z.infer<typeof favoritePageSchema>["data"];
  total: number;
};

export const FAVORITES_PAGE_SIZE = 20;

export class FavoriteApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function favoriteListKey(accountId: string | null) {
  return ["favorite-list", accountId] as const;
}

export function favoriteMembership(accountId: string | null, id: string) {
  return {
    queryKey: ["favorite-membership", accountId],
    predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
      Array.isArray(queryKey[2]) && queryKey[2].includes(id),
  };
}

export function favoritesHref(offset: number) {
  return offset > 0 ? `/favorit?offset=${offset}` : "/favorit";
}

export async function fetchFavoritePage(
  offset: number,
  signal: AbortSignal,
): Promise<FavoritePageData> {
  const response = await fetch(
    `/api/v1/favorites?limit=${FAVORITES_PAGE_SIZE}&offset=${offset}`,
    { signal },
  );
  if (!response.ok)
    throw new FavoriteApiError(
      response.status,
      "Daftar favorit belum dapat dimuat.",
    );
  const { data, meta } = favoritePageSchema.parse(await response.json());
  return { data, total: meta.total };
}

export async function changeFavorite(id: string, add: boolean) {
  if (!navigator.onLine)
    throw new Error("Kamu sedang offline. Coba lagi setelah terhubung.");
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
  if (!response.ok && (add || response.status !== 404)) {
    throw new FavoriteApiError(
      response.status,
      response.status === 401
        ? "Sesi berakhir. Masuk kembali untuk mengubah favorit."
        : "Favorit belum dapat diubah. Coba lagi.",
    );
  }
}

import { addFavorite, listFavorites } from "@/lib/favorites/favorites";
import {
  privateHeaders as favoriteHeaders,
  authenticatedResponse,
} from "@/lib/http/authenticated-response";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import {
  favoriteBodySchema,
  favoritesQuerySchema,
} from "@/lib/validation/favorites";

export async function GET(request: Request) {
  const query = favoritesQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success)
    return fail(
      toValidationError(query.error),
      { request_id: getRequestId(request) },
      favoriteHeaders,
    );

  return authenticatedResponse(
    request,
    "favorit",
    async ({ supabase, id }, meta) => {
      const result = await listFavorites(supabase, id, query.data);
      const { limit, offset } = query.data;
      return ok(
        result.data,
        {
          ...meta,
          total: result.total,
          limit,
          offset,
          has_more: offset + limit < result.total,
        },
        { headers: favoriteHeaders },
      );
    },
    "favorites",
  );
}

export async function POST(request: Request) {
  const body = favoriteBodySchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success)
    return fail(
      toValidationError(body.error),
      { request_id: getRequestId(request) },
      favoriteHeaders,
    );

  return authenticatedResponse(
    request,
    "favorit",
    async ({ supabase, id }, meta) => {
      const favorite = await addFavorite(supabase, id, body.data.place_id);
      if (!favorite)
        return fail(
          { code: "NOT_FOUND", message: "Tempat tidak ditemukan." },
          meta,
          favoriteHeaders,
        );
      if (favorite.status === "conflict")
        return fail(
          {
            code: "CONFLICT",
            message: "Favorit baru saja berubah. Coba lagi.",
          },
          meta,
          favoriteHeaders,
        );
      return ok(
        {
          ...favorite.data,
          created_at: new Date(favorite.data.created_at).toISOString(),
        },
        meta,
        {
          status: favorite.status === "created" ? 201 : 200,
          headers: favoriteHeaders,
        },
      );
    },
    "favorites",
  );
}

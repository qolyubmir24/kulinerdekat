import { removeFavorite } from "@/lib/favorites/favorites";
import {
  privateHeaders as favoriteHeaders,
  authenticatedResponse,
} from "@/lib/http/authenticated-response";
import { fail } from "@/lib/http/fail";
import { getRequestId } from "@/lib/http/requestId";
import { placeIdSchema } from "@/lib/validation/places";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ placeId: string }> },
) {
  const id = placeIdSchema.safeParse((await params).placeId);
  if (!id.success)
    return fail(
      { code: "NOT_FOUND", message: "Favorit tidak ditemukan." },
      { request_id: getRequestId(request) },
      favoriteHeaders,
    );

  return authenticatedResponse(
    request,
    "favorit",
    async (account, meta) => {
      if (!(await removeFavorite(account.supabase, account.id, id.data))) {
        return fail(
          { code: "NOT_FOUND", message: "Favorit tidak ditemukan." },
          meta,
          favoriteHeaders,
        );
      }
      return new Response(null, {
        status: 204,
        headers: { ...favoriteHeaders, "X-Request-ID": meta.request_id },
      });
    },
    "favorites",
  );
}

import { removeFavorite } from "@/lib/favorites/favorites";
import { favoriteHeaders, respondToFavorite } from "@/lib/favorites/response";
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

  return respondToFavorite(request, async (account, meta) => {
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
  });
}

import {
  authenticatedResponse,
  privateHeaders,
} from "@/lib/http/authenticated-response";
import { fail } from "@/lib/http/fail";
import { getRequestId } from "@/lib/http/requestId";
import { deleteReview } from "@/lib/reviews/reviews";
import { placeIdSchema } from "@/lib/validation/places";

const missing = {
  code: "NOT_FOUND",
  message: "Ulasan tidak ditemukan.",
} as const;

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = placeIdSchema.safeParse((await params).id);
  if (!id.success)
    return fail(missing, { request_id: getRequestId(request) }, privateHeaders);

  return authenticatedResponse(request, "ulasan", async (account, meta) => {
    if (!(await deleteReview(account.supabase, account.id, id.data)))
      return fail(missing, meta, privateHeaders);
    return new Response(null, {
      status: 204,
      headers: { ...privateHeaders, "X-Request-ID": meta.request_id },
    });
  });
}

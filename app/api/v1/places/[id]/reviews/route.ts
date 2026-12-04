import { getVerifiedAccount } from "@/lib/auth/account";
import {
  authenticatedResponse,
  privateHeaders,
} from "@/lib/http/authenticated-response";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { listReviews, placeRating, saveReview } from "@/lib/reviews/reviews";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { placeIdSchema } from "@/lib/validation/places";
import { reviewBodySchema, reviewQuerySchema } from "@/lib/validation/reviews";

type Context = { params: Promise<{ id: string }> };
const missingPlace = {
  code: "NOT_FOUND",
  message: "Tempat tidak ditemukan.",
} as const;

export async function GET(request: Request, { params }: Context) {
  const meta = { request_id: getRequestId(request) };
  const id = placeIdSchema.safeParse((await params).id);
  if (!id.success) return fail(missingPlace, meta, privateHeaders);
  const query = reviewQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success)
    return fail(toValidationError(query.error), meta, privateHeaders);

  try {
    const account = await getVerifiedAccount(
      request.headers.get("authorization"),
    );
    const result = await listReviews(
      account?.supabase ?? getSupabasePublicClient(),
      id.data,
      account?.id,
      query.data,
    );
    if (!result) return fail(missingPlace, meta, privateHeaders);
    const { limit, offset } = query.data;
    return ok(
      result.data,
      {
        ...meta,
        total: result.total,
        summary: result.summary,
        limit,
        offset,
        has_more: offset + limit < result.total,
      },
      { headers: privateHeaders },
    );
  } catch {
    return fail(
      { code: "INTERNAL_ERROR", message: "Ulasan belum dapat dimuat." },
      meta,
      privateHeaders,
    );
  }
}

export async function POST(request: Request, { params }: Context) {
  const meta = { request_id: getRequestId(request) };
  const id = placeIdSchema.safeParse((await params).id);
  if (!id.success) return fail(missingPlace, meta, privateHeaders);
  const body = reviewBodySchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!body.success)
    return fail(toValidationError(body.error), meta, privateHeaders);

  return authenticatedResponse(
    request,
    "ulasan",
    async (account, responseMeta) => {
      if (!(await placeRating(account.supabase, id.data)))
        return fail(missingPlace, responseMeta, privateHeaders);
      const result = await saveReview(
        account.supabase,
        account.id,
        id.data,
        body.data,
      );
      if (!result)
        return fail(
          { code: "CONFLICT", message: "Ulasan baru saja berubah. Coba lagi." },
          responseMeta,
          privateHeaders,
        );
      const rating = await placeRating(account.supabase, id.data);
      return ok(
        result.data,
        { ...responseMeta, place_rating: rating },
        { status: result.status, headers: privateHeaders },
      );
    },
    "reviews",
  );
}

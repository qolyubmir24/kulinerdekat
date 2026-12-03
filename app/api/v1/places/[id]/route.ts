// GET /api/v1/places/{id} — detail tempat (API.md §3.3).
import type { NextRequest } from "next/server";

import { getVerifiedAccount } from "@/lib/auth/account";

import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getPlaceDetail } from "@/lib/places/detail";
import { placeDetailQuerySchema, placeIdSchema } from "@/lib/validation/places";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };
  const { id } = await context.params;

  // UUID tidak valid diperlakukan sebagai "tidak ditemukan" (bukan 400).
  if (!placeIdSchema.safeParse(id).success) {
    return fail(
      { code: "NOT_FOUND", message: "Tempat tidak ditemukan." },
      meta,
    );
  }

  const parsedQuery = placeDetailQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsedQuery.success) {
    return fail(toValidationError(parsedQuery.error), meta);
  }

  try {
    const account = await getVerifiedAccount(
      request.headers.get("authorization"),
    );
    const place = await getPlaceDetail(id, parsedQuery.data, account);
    if (!place) {
      return fail(
        { code: "NOT_FOUND", message: "Tempat tidak ditemukan." },
        meta,
      );
    }
    return ok(
      place,
      {
        request_id: requestId,
        took_ms: Date.now() - started,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("detail tempat gagal", {
      requestId,
      id,
      error: error instanceof Error ? error.message : String(error),
    });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat detail tempat." },
      meta,
    );
  }
}

// GET /api/v1/places — pencarian nama + bbox (API.md §3.2).
import type { NextRequest } from "next/server";

import { mapSearchRow, type SearchPlaceRow } from "@/lib/api/search";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { placeSearchSchema } from "@/lib/validation/places";

export const dynamic = "force-dynamic";

/** `%`/`_`/`\` pada q diperlakukan literal, bukan wildcard ILIKE. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

export async function GET(request: NextRequest) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };

  const parsed = placeSearchSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!parsed.success) {
    return fail(toValidationError(parsed.error), meta);
  }

  const query = parsed.data;
  const categories = query.categories.length > 0 ? query.categories : undefined;
  const bbox = query.bbox;
  const args = {
    p_open_only: query.open_only,
    p_q: query.q ? escapeLike(query.q) : undefined,
    p_min_lng: bbox?.minLng,
    p_min_lat: bbox?.minLat,
    p_max_lng: bbox?.maxLng,
    p_max_lat: bbox?.maxLat,
    p_categories: categories,
    p_sort: query.sort,
  };

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase.rpc("search_places", {
    ...args,
    p_limit: query.limit,
    p_offset: query.offset,
  });

  if (error) {
    console.error("search RPC gagal", { requestId, message: error.message });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal mencari tempat." },
      meta,
    );
  }

  const rows = (data ?? []) as unknown as SearchPlaceRow[];
  let total = rows.length > 0 ? Number(rows[0].total_count) : 0;

  // Halaman kosong karena offset melewati akhir: ambil total dari baris pertama.
  if (rows.length === 0 && query.offset > 0) {
    const { data: countData, error: countError } = await supabase.rpc(
      "search_places",
      { ...args, p_limit: 1, p_offset: 0 },
    );
    if (countError) {
      console.error("search total gagal", {
        requestId,
        message: countError.message,
      });
      return fail(
        { code: "INTERNAL_ERROR", message: "Gagal mencari tempat." },
        meta,
      );
    }
    total = Number(
      (countData as unknown as SearchPlaceRow[] | null)?.[0]?.total_count ?? 0,
    );
  }

  return ok(rows.map(mapSearchRow), {
    request_id: requestId,
    took_ms: Date.now() - started,
    total,
    limit: query.limit,
    offset: query.offset,
    has_more: query.offset + rows.length < total,
  });
}

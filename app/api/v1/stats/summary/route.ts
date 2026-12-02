// GET /api/v1/stats/summary (API.md §3.11).
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { publicCacheHeaders } from "@/lib/http/public-cache";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import {
  noHotspotQuerySchema,
  statsSummarySchema,
} from "@/lib/validation/hotspots";

export async function GET(request: Request) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };
  const query = noHotspotQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success) return fail(toValidationError(query.error), meta);

  try {
    const { data, error } = await getSupabasePublicClient()
      .rpc("stats_summary")
      .maybeSingle();
    if (error) throw error;
    if (data === null) {
      return fail(
        {
          code: "DATA_UNAVAILABLE",
          message: "Analisis hotspot belum dijalankan.",
        },
        meta,
      );
    }

    return ok(
      statsSummarySchema.parse(data),
      { ...meta, took_ms: Date.now() - started },
      {
        headers: publicCacheHeaders(request, "s-maxage=600"),
      },
    );
  } catch (error) {
    console.error("Ringkasan statistik gagal dimuat", { requestId, error });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat ringkasan statistik." },
      meta,
    );
  }
}

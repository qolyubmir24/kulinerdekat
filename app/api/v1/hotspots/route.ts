// GET /api/v1/hotspots (API.md §3.9).
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { publicCacheHeaders } from "@/lib/http/public-cache";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import {
  hotspotsListSchema,
  hotspotsQuerySchema,
} from "@/lib/validation/hotspots";

export async function GET(request: Request) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };
  const query = hotspotsQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success) {
    return fail(toValidationError(query.error), meta);
  }

  try {
    const { bbox, min_places, sort, limit } = query.data;
    const { data, error } = await getSupabasePublicClient().rpc(
      "hotspots_list",
      {
        p_min_lng: bbox?.minLng,
        p_min_lat: bbox?.minLat,
        p_max_lng: bbox?.maxLng,
        p_max_lat: bbox?.maxLat,
        p_min_places: min_places,
        p_sort: sort,
        p_limit: limit,
      },
    );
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

    const result = hotspotsListSchema.parse(data);
    return ok(
      result.data,
      { ...result.meta, ...meta, took_ms: Date.now() - started },
      {
        headers: publicCacheHeaders(
          request,
          "s-maxage=3600, stale-while-revalidate=86400",
        ),
      },
    );
  } catch (error) {
    console.error("Daftar hotspot gagal dimuat", { requestId, error });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat daftar hotspot." },
      meta,
    );
  }
}

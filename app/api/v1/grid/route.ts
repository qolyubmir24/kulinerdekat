// GET /api/v1/grid (API.md §3.8).
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { publicCacheHeaders } from "@/lib/http/public-cache";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { gridQuerySchema, gridRpcResultSchema } from "@/lib/validation/grid";

export async function GET(request: Request) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };
  const query = gridQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success) {
    return fail(toValidationError(query.error), meta);
  }

  try {
    const { bbox, class: cellClass, limit, offset } = query.data;
    const { data, error } = await getSupabasePublicClient().rpc(
      "grid_geojson",
      {
        p_min_lng: bbox.minLng,
        p_min_lat: bbox.minLat,
        p_max_lng: bbox.maxLng,
        p_max_lat: bbox.maxLat,
        p_class: cellClass,
        p_limit: limit,
        p_offset: offset,
      },
    );
    if (error) {
      throw error;
    }
    if (data === null) {
      return fail(
        {
          code: "DATA_UNAVAILABLE",
          message: "Analisis hotspot belum dijalankan.",
        },
        meta,
      );
    }

    const grid = gridRpcResultSchema.parse(data);
    return ok(
      grid.data,
      { ...grid.meta, ...meta, took_ms: Date.now() - started },
      {
        headers: publicCacheHeaders(
          request,
          "s-maxage=3600, stale-while-revalidate=86400",
        ),
      },
    );
  } catch (error) {
    console.error("Grid gagal dimuat", { requestId, error });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat grid kepadatan." },
      meta,
    );
  }
}

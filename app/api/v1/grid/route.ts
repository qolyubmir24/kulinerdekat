// GET /api/v1/grid (API.md §3.8).
import { createClient } from "@supabase/supabase-js";

import { getSupabasePublicEnv } from "@/lib/config";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { gridQuerySchema, gridRpcResultSchema } from "@/lib/validation/grid";
import type { Database } from "@/types/database";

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
    const env = getSupabasePublicEnv();
    const supabase = createClient<Database>(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { bbox, class: cellClass, limit, offset } = query.data;
    const { data, error } = await supabase.rpc("grid_geojson", {
      p_min_lng: bbox.minLng,
      p_min_lat: bbox.minLat,
      p_max_lng: bbox.maxLng,
      p_max_lat: bbox.maxLat,
      p_class: cellClass,
      p_limit: limit,
      p_offset: offset,
    });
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
        headers: {
          // ID korelasi yang dikirim pemanggil berlaku untuk responsnya sendiri.
          "Cache-Control": request.headers.has("x-request-id")
            ? "private, no-store"
            : "public, s-maxage=3600, stale-while-revalidate=86400",
          Vary: "X-Request-ID",
        },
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

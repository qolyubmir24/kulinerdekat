// GET /api/v1/hotspots/{clusterId} (API.md §3.10).
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { publicCacheHeaders } from "@/lib/http/public-cache";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import {
  clusterIdSchema,
  hotspotDetailSchema,
  noHotspotQuerySchema,
} from "@/lib/validation/hotspots";

const notFound = {
  code: "NOT_FOUND",
  message: "Klaster tidak ditemukan.",
} as const;

export async function GET(
  request: Request,
  context: { params: Promise<{ clusterId: string }> },
) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };
  const id = clusterIdSchema.safeParse((await context.params).clusterId);
  if (!id.success) return fail(notFound, meta);

  const query = noHotspotQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success) return fail(toValidationError(query.error), meta);

  try {
    const { data, error } = await getSupabasePublicClient().rpc(
      "hotspot_detail",
      { p_cluster_id: id.data },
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

    const result = hotspotDetailSchema.parse(data);
    const responseMeta = {
      ...result.meta,
      ...meta,
      took_ms: Date.now() - started,
    };
    if (result.data === null) return fail(notFound, responseMeta);

    return ok(result.data, responseMeta, {
      headers: publicCacheHeaders(request, "s-maxage=600"),
    });
  } catch (error) {
    console.error("Detail hotspot gagal dimuat", { requestId, error });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat detail hotspot." },
      meta,
    );
  }
}

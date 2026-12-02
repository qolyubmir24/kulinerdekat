// GET /api/v1/places/nearby — API.md §3.1.
import type { NextRequest } from "next/server";

import { mapNearbyRow, type NearbyPlaceRow } from "@/lib/api/nearby";
import { fail } from "@/lib/http/fail";
import { toValidationError } from "@/lib/http/errors";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { nearbyQuerySchema } from "@/lib/validation/places";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const started = Date.now();
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };

  const parsed = nearbyQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams)
  );
  if (!parsed.success) {
    return fail(toValidationError(parsed.error), meta);
  }

  const query = parsed.data;
  const categories = query.categories.length > 0 ? query.categories : undefined;
  const supabase = await getSupabaseServerClient();

  const [placesResult, countResult] = await Promise.all([
    supabase.rpc("nearby_places", {
      p_lat: query.lat,
      p_lng: query.lng,
      p_radius_m: query.radius,
      p_categories: categories,
      p_open_only: query.open_only,
      p_limit: query.limit,
      p_offset: query.offset,
    }),
    supabase.rpc("nearby_places_count", {
      p_lat: query.lat,
      p_lng: query.lng,
      p_radius_m: query.radius,
      p_categories: categories,
      p_open_only: query.open_only,
    }),
  ]);

  if (placesResult.error || countResult.error) {
    // Detail error hanya di log server — jangan bocorkan ke client.
    console.error("nearby RPC gagal", {
      requestId,
      places: placesResult.error?.message,
      count: countResult.error?.message,
    });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat tempat terdekat." },
      meta
    );
  }

  const rows = (placesResult.data ?? []) as unknown as NearbyPlaceRow[];
  const total = Number(countResult.data ?? 0);

  return ok(rows.map(mapNearbyRow), {
    request_id: requestId,
    took_ms: Date.now() - started,
    total,
    limit: query.limit,
    offset: query.offset,
    has_more: query.offset + rows.length < total,
    radius_m: query.radius,
    origin: { lat: query.lat, lng: query.lng },
  });
}

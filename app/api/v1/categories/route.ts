// GET /api/v1/categories — API.md §3.7. Cache 1 jam (Data Cache + header).
import { unstable_cache } from "next/cache";
import type { NextRequest } from "next/server";

import { mapCategoryRow, type CategoryRow } from "@/lib/api/categories";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";

const getCategories = unstable_cache(
  async () => {
    // Tanpa cookie: data publik & cache aman dipakai bersama semua pengguna.
    const { data, error } = await getSupabasePublicClient().rpc(
      "categories_with_counts",
    );
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as CategoryRow[];
  },
  ["categories-with-counts"],
  { revalidate: 3600, tags: ["categories"] }
);

export async function GET(request: NextRequest) {
  const started = Date.now();
  const requestId = getRequestId(request);

  try {
    const rows = await getCategories();
    return ok(rows.map(mapCategoryRow), {
      request_id: requestId,
      took_ms: Date.now() - started,
      total: rows.length,
    }, {
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    console.error("categories gagal", { requestId, error });
    return fail(
      { code: "INTERNAL_ERROR", message: "Gagal memuat kategori." },
      { request_id: requestId }
    );
  }
}

// GET /api/v1/categories — API.md §3.7. Cache 1 jam (Data Cache + header).
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import type { NextRequest } from "next/server";

import { mapCategoryRow, type CategoryRow } from "@/lib/api/categories";
import { getEnv } from "@/lib/config";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";

export const runtime = "nodejs";

const getCategories = unstable_cache(
  async () => {
    const env = getEnv();
    // Tanpa cookie: data publik & cache aman dipakai bersama semua pengguna.
    const supabase = createClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
    const { data, error } = await supabase.rpc("categories_with_counts");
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

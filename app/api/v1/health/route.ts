import { version } from "@/package.json";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabasePublicClient } from "@/lib/supabase/public";
import { z } from "zod";

const querySchema = z.strictObject({});
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const meta = { request_id: getRequestId(request) };
  const query = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!query.success)
    return fail(toValidationError(query.error), meta, headers);

  try {
    const supabase = getSupabasePublicClient();
    const [places, latest] = await Promise.all([
      supabase
        .from("places")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true),
      supabase
        .from("analysis_runs")
        .select("id,finished_at")
        .eq("status", "success")
        .order("finished_at", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle(),
    ]);
    const finishedAt = latest.data?.finished_at;
    if (
      places.error ||
      latest.error ||
      !places.count ||
      !latest.data ||
      !finishedAt
    ) {
      return fail(
        { code: "DATA_UNAVAILABLE", message: "Data kuliner belum siap." },
        meta,
        headers,
      );
    }

    return ok(
      {
        status: "ok",
        db: "ok",
        latest_run: {
          id: latest.data.id,
          status: "success",
          computed_at: finishedAt,
        },
        place_count: places.count,
        version,
      },
      meta,
      { headers },
    );
  } catch {
    return fail(
      { code: "DATA_UNAVAILABLE", message: "Data kuliner belum siap." },
      meta,
      headers,
    );
  }
}

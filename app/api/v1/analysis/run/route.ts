// POST /api/v1/analysis/run — API.md §3.18.
import { createHash, timingSafeEqual } from "node:crypto";

import { getAnalysisEnv } from "@/lib/config";
import { toValidationError } from "@/lib/http/errors";
import { fail } from "@/lib/http/fail";
import { ok } from "@/lib/http/ok";
import { getRequestId } from "@/lib/http/requestId";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { analysisBodySchema } from "@/lib/validation/analysis";

export const runtime = "nodejs";
export const maxDuration = 60;

const analysisError = {
  code: "INTERNAL_ERROR",
  message: "Gagal menjalankan analisis spasial.",
} as const;

function secretMatches(provided: string | null, expected: string): boolean {
  if (provided === null) return false;
  const presentedDigest = createHash("sha256").update(provided).digest();
  const expectedDigest = createHash("sha256").update(expected).digest();
  return timingSafeEqual(presentedDigest, expectedDigest);
}

export async function POST(request: Request) {
  const requestId = getRequestId(request);
  const meta = { request_id: requestId };

  let body: unknown;
  try {
    const text = await request.text();
    body = text.trim() ? JSON.parse(text) : {};
  } catch {
    return fail(
      { code: "VALIDATION_ERROR", message: "Body harus berupa JSON valid." },
      meta,
    );
  }

  const parsed = analysisBodySchema.safeParse(body);
  if (!parsed.success) {
    return fail(toValidationError(parsed.error), meta);
  }

  try {
    const env = getAnalysisEnv();
    if (
      !secretMatches(
        request.headers.get("x-analysis-secret"),
        env.ANALYSIS_SECRET,
      )
    ) {
      return fail(
        { code: "FORBIDDEN", message: "Akses analisis ditolak." },
        meta,
      );
    }

    const supabase = getSupabaseAdminClient(
      env.NEXT_PUBLIC_SUPABASE_URL,
      env.SUPABASE_SERVICE_ROLE_KEY,
    );
    const quota = await supabase.rpc("claim_analysis_run_slot");
    if (quota.error || quota.data === null) {
      console.error("Kuota analisis gagal diperiksa", {
        requestId,
        code: quota.error?.code,
      });
      return fail(analysisError, meta);
    }
    if (quota.data > 0) {
      return fail(
        {
          code: "RATE_LIMITED",
          message: "Batas tiga request analisis per jam tercapai.",
        },
        meta,
        { "Retry-After": String(quota.data) },
      );
    }

    const { cell_size_m, eps_m, minpoints } = parsed.data;
    const result = await supabase.rpc("run_analysis", {
      p_cell_size: cell_size_m,
      p_eps_m: eps_m,
      p_minpoints: minpoints,
    });
    if (result.error || !result.data) {
      console.error("RPC analisis gagal", {
        requestId,
        code: result.error?.code,
      });
      return fail(analysisError, meta);
    }

    const runId = result.data;
    const run = await supabase
      .from("analysis_runs")
      .select("status, started_at, finished_at")
      .eq("id", runId)
      .single();

    if (run.error || !run.data) {
      console.error("Status analisis gagal dibaca", {
        requestId,
        runId,
        code: run.error?.code,
      });
      return fail(analysisError, { ...meta, run_id: runId });
    }

    const runMeta = {
      ...meta,
      started_at: run.data.started_at,
      finished_at: run.data.finished_at,
    };
    if (run.data.status !== "success") {
      return fail(analysisError, { ...runMeta, run_id: runId });
    }
    return ok({ run_id: runId, status: "success" }, runMeta);
  } catch {
    console.error("Endpoint analisis gagal", { requestId });
    return fail(analysisError, meta);
  }
}

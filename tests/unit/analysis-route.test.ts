import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/v1/analysis/run/route";
import { getAnalysisEnv } from "@/lib/config";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const secret = "test-analysis-secret-32-characters";
const runId = "6f482a1e-d56f-4fcf-9fda-d53bb0a56032";
const timestamps = {
  started_at: "2026-12-02T03:20:00Z",
  finished_at: "2026-12-02T03:20:02Z",
};

vi.mock("@/lib/config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/config")>()),
  getAnalysisEnv: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdminClient: vi.fn() }));

function request(body?: string, token: string | null = secret) {
  const headers = new Headers({ "x-request-id": "analysis-test" });
  if (token !== null) headers.set("x-analysis-secret", token);
  return new Request("http://localhost/api/v1/analysis/run", {
    method: "POST",
    headers,
    body,
  });
}

describe("POST /api/v1/analysis/run", () => {
  const rpc = vi.fn();
  const single = vi.fn();
  const eq = vi.fn(() => ({ single }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));

  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockReset();
    single.mockReset();
    vi.mocked(getAnalysisEnv).mockReturnValue({
      NEXT_PUBLIC_SUPABASE_URL: "https://example.test",
      SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
      ANALYSIS_SECRET: secret,
    });
    vi.mocked(getSupabaseAdminClient).mockReturnValue({
      rpc,
      from,
    } as unknown as ReturnType<typeof getSupabaseAdminClient>);
  });

  it.each([
    "{",
    "null",
    '{"cell_size_m":1}',
    '{"eps_m":1001}',
    '{"minpoints":"8"}',
  ])(
    "menolak body tidak valid (%s) sebelum database dipanggil",
    async (body) => {
      const response = await POST(request(body));
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({
        error: { code: "VALIDATION_ERROR" },
        meta: { request_id: "analysis-test" },
      });
      expect(rpc).not.toHaveBeenCalled();
    },
  );

  it.each([null, "secret-salah"])("menolak kredensial %s", async (token) => {
    const response = await POST(request(undefined, token));
    expect(response.status).toBe(403);
    expect(getSupabaseAdminClient).not.toHaveBeenCalled();
  });

  it("mengembalikan Retry-After tanpa menjalankan analisis saat kuota habis", async () => {
    rpc.mockResolvedValueOnce({ data: 120, error: null });
    const response = await POST(request());
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("120");
    expect(rpc.mock.calls).toEqual([["claim_analysis_run_slot"]]);
  });

  it("menggunakan parameter default dan mengembalikan status final", async () => {
    rpc
      .mockResolvedValueOnce({ data: 0, error: null })
      .mockResolvedValueOnce({ data: runId, error: null });
    single.mockResolvedValueOnce({
      data: { status: "success", ...timestamps },
      error: null,
    });

    const response = await POST(request());
    expect(rpc).toHaveBeenNthCalledWith(2, "run_analysis", {
      p_cell_size: 500,
      p_eps_m: 300,
      p_minpoints: 8,
    });
    expect(from).toHaveBeenCalledWith("analysis_runs");
    expect(eq).toHaveBeenCalledWith("id", runId);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      data: { run_id: runId, status: "success" },
      meta: { request_id: "analysis-test", ...timestamps },
    });
  });

  it("meneruskan parameter khusus dan mengembalikan ID run yang tercatat gagal", async () => {
    rpc
      .mockResolvedValueOnce({ data: 0, error: null })
      .mockResolvedValueOnce({ data: runId, error: null });
    single.mockResolvedValueOnce({
      data: { status: "failed", ...timestamps },
      error: null,
    });

    const response = await POST(
      request('{"cell_size_m":750,"eps_m":350,"minpoints":9}'),
    );
    expect(rpc).toHaveBeenNthCalledWith(2, "run_analysis", {
      p_cell_size: 750,
      p_eps_m: 350,
      p_minpoints: 9,
    });
    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({
      error: { code: "INTERNAL_ERROR" },
      meta: { request_id: "analysis-test", run_id: runId, ...timestamps },
    });
  });
});

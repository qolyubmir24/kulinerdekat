import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET as getDetail } from "@/app/api/v1/hotspots/[clusterId]/route";
import { GET as getList } from "@/app/api/v1/hotspots/route";
import { GET as getSummary } from "@/app/api/v1/stats/summary/route";
import { getSupabasePublicClient } from "@/lib/supabase/public";

vi.mock("@/lib/supabase/public", () => ({ getSupabasePublicClient: vi.fn() }));

const rpc = vi.fn();
const meta = {
  run_id: "8d1572b1-0000-4000-8000-000000000001",
  computed_at: "2026-12-02T03:20:02Z",
};

function request(path: string) {
  return new Request(`http://localhost/api/v1/${path}`, {
    headers: { "x-request-id": "hotspots-test" },
  });
}

beforeEach(() => {
  rpc.mockReset();
  vi.mocked(getSupabasePublicClient).mockReturnValue({
    rpc,
  } as unknown as ReturnType<typeof getSupabasePublicClient>);
});

describe("API hotspot dan statistik", () => {
  it.each([
    "sort=label",
    "limit=251",
    "min_places=0",
    "bbox=110.4,-7.7,110.3,-7.8",
  ])("menolak filter yang tidak valid (%s)", async (query) => {
    const response = await getList(request(`hotspots?${query}`));
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("mengirim filter ke RPC dan mengembalikan daftar kosong yang valid", async () => {
    rpc.mockResolvedValue({
      data: {
        data: [],
        meta: { ...meta, total: 0, thresholds: { eps_m: 300, minpoints: 8 } },
      },
      error: null,
    });
    const response = await getList(
      request(
        "hotspots?bbox=110.3,-7.9,110.4,-7.8&min_places=10&sort=area&limit=5",
      ),
    );
    expect(rpc).toHaveBeenCalledWith("hotspots_list", {
      p_min_lng: 110.3,
      p_min_lat: -7.9,
      p_max_lng: 110.4,
      p_max_lat: -7.8,
      p_min_places: 10,
      p_sort: "area",
      p_limit: 5,
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: [],
      meta: { ...meta, request_id: "hotspots-test" },
    });
  });

  it("menerima ID nol dan membedakan klaster yang hilang dari analisis yang belum ada", async () => {
    rpc
      .mockResolvedValueOnce({ data: { data: null, meta }, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    const context = { params: Promise.resolve({ clusterId: "0" }) };
    const missing = await getDetail(request("hotspots/0"), context);
    expect(rpc).toHaveBeenCalledWith("hotspot_detail", { p_cluster_id: 0 });
    expect(missing.status).toBe(404);
    expect((await getDetail(request("hotspots/0"), context)).status).toBe(503);
  });

  it("mengembalikan 404 untuk ID di luar rentang database", async () => {
    const response = await getDetail(request("hotspots/2147483648"), {
      params: Promise.resolve({ clusterId: "2147483648" }),
    });
    expect(response.status).toBe(404);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("mengembalikan 503 untuk statistik kosong dan meneruskan angka dari snapshot", async () => {
    const stats = {
      total_places: 91,
      hotspot_cells: 4,
      quiet_cells: 2,
      clusters: 2,
      area_km2: 1.22,
      computed_at: meta.computed_at,
    };
    rpc
      .mockReturnValueOnce({
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      })
      .mockReturnValueOnce({
        maybeSingle: vi.fn().mockResolvedValue({ data: stats, error: null }),
      });
    expect((await getSummary(request("stats/summary"))).status).toBe(503);
    const response = await getSummary(request("stats/summary"));
    expect(rpc).toHaveBeenCalledWith("stats_summary");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: stats,
      meta: { request_id: "hotspots-test" },
    });
  });
});

import { createClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/v1/grid/route";

vi.mock("@supabase/supabase-js", () => ({ createClient: vi.fn() }));

const rpc = vi.fn();
const grid = {
  data: { type: "FeatureCollection", features: [] },
  meta: {
    run_id: "48de6ff1-69cd-4153-8dfc-1e543af11021",
    computed_at: "2026-12-02T03:20:02Z",
    cell_size_m: 500,
    thresholds: { p10: 0, p25: 0, p75: 3, p90: 11 },
    total: 0,
    returned: 0,
  },
};

function request(query = "") {
  return new Request(`http://localhost/api/v1/grid${query}`, {
    headers: { "x-request-id": "grid-test" },
  });
}

describe("GET /api/v1/grid", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.test");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    rpc.mockReset();
    vi.mocked(createClient).mockReturnValue({ rpc } as unknown as ReturnType<
      typeof createClient
    >);
  });

  afterEach(() => vi.unstubAllEnvs());

  it.each([
    "?bbox=110.3,,110.5,0",
    "?bbox=110.5,-7.9,110.3,-7.65",
    "?limit=2501",
    "?offset=-1",
    "?class=padat",
  ])("menolak query tidak valid (%s)", async (query) => {
    const response = await GET(request(query));
    expect(response.status).toBe(400);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("mengembalikan 503 bila belum ada run sukses", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const response = await GET(request());
    expect(rpc).toHaveBeenCalledWith("grid_geojson", {
      p_min_lng: 110.3,
      p_min_lat: -7.9,
      p_max_lng: 110.5,
      p_max_lat: -7.65,
      p_class: undefined,
      p_limit: 1000,
      p_offset: 0,
    });
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: { code: "DATA_UNAVAILABLE" },
      meta: { request_id: "grid-test" },
    });
  });

  it("meneruskan filter dan mengembalikan GeoJSON kosong jika bbox tidak berisi sel", async () => {
    rpc.mockResolvedValue({ data: grid, error: null });
    const response = await GET(
      request("?bbox=111,-8,112,-7&class=hotspot&limit=10&offset=2"),
    );
    expect(rpc).toHaveBeenCalledWith("grid_geojson", {
      p_min_lng: 111,
      p_min_lat: -8,
      p_max_lng: 112,
      p_max_lat: -7,
      p_class: "hotspot",
      p_limit: 10,
      p_offset: 2,
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.json()).toMatchObject({
      data: grid.data,
      meta: { ...grid.meta, request_id: "grid-test" },
    });
  });
});

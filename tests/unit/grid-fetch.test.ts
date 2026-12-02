import { afterEach, expect, it, vi } from "vitest";

import { fetchGrid } from "@/lib/api/grid";

const runId = "b1d9f538-f3cf-4d91-a6a3-7cb3b6f6dcf8";

function page(id: string, run = runId) {
  return Response.json({
    data: {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          id,
          properties: { poi_count: 0, dominant_category: null, class: "quiet" },
          geometry: {
            type: "Polygon",
            coordinates: [
              [
                [110.3, -7.8],
                [110.4, -7.8],
                [110.4, -7.7],
                [110.3, -7.8],
              ],
            ],
          },
        },
      ],
    },
    meta: {
      run_id: run,
      computed_at: "2026-12-02T03:20:02Z",
      cell_size_m: 500,
      thresholds: { p10: 0, p25: 0, p75: 3, p90: 11 },
      total: 2,
      returned: 1,
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

it("merangkai halaman grid dari run yang sama sampai jumlah total terpenuhi", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(page("a"))
    .mockResolvedValueOnce(page("b"));
  vi.stubGlobal("fetch", mock);
  const grid = await fetchGrid(
    "110.3,-7.9,110.5,-7.65",
    new AbortController().signal,
  );
  expect(mock.mock.calls[1][0]).toContain("offset=1");
  expect(grid.data.features.map(({ id }) => id)).toEqual(["a", "b"]);
  expect(grid.meta.returned).toBe(2);
});

it("menolak menggabungkan halaman dari dua run berbeda", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(page("a"))
      .mockResolvedValueOnce(page("b", "48de6ff1-69cd-4153-8dfc-1e543af11021")),
  );
  await expect(
    fetchGrid("110.3,-7.9,110.5,-7.65", new AbortController().signal),
  ).rejects.toThrow("Analisis baru tersedia");
});

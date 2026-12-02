import { expect, test } from "@playwright/test";

const centroid = { lat: -7.7956, lng: 110.3695 };
const runId = "ad15a93e-b86a-49e9-905a-2ed5ecbca87a";
const placeId = "cbb5ffab-ee65-4c45-9b77-b4c7bd619887";
const computedAt = "2026-12-02T05:01:30.000Z";
const category = { slug: "restoran", label: "Restoran" };
const rating = { avg: 4.7, count: 12 };
const cluster = {
  cluster_id: 0,
  label: "Kawasan Uji",
  centroid,
  poi_count: 73,
  area_km2: 0.42,
  density_per_km2: 173.8,
  dominant_category: category,
};
const meta = { request_id: "test", run_id: runId, computed_at: computedAt };
const ring = [
  [110.352, -7.784],
  [110.387, -7.784],
  [110.387, -7.807],
  [110.352, -7.807],
  [110.352, -7.784],
];

test.beforeEach(async ({ page }) => {
  await page.route(
    /https:\/\/[^/]*(?:openstreetmap\.org|cartocdn\.com)\//,
    (route) => route.abort(),
  );
  await page.route("**/api/v1/grid?*", (route) =>
    route.fulfill({
      json: {
        data: { type: "FeatureCollection", features: [] },
        meta: {
          ...meta,
          cell_size_m: 500,
          thresholds: { p10: 0, p25: 0, p75: 3, p90: 10 },
          total: 0,
          returned: 0,
        },
      },
    }),
  );
});

for (const width of [360, 1280]) {
  test(`menjelajahi rincian hotspot pada lebar ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/api/v1/stats/summary", (route) =>
      route.fulfill({
        json: {
          data: {
            total_places: 1000,
            hotspot_cells: 5,
            quiet_cells: 8,
            clusters: 1,
            area_km2: 0.42,
            computed_at: computedAt,
          },
          meta,
        },
      }),
    );
    await page.route("**/api/v1/hotspots?limit=250", (route) =>
      route.fulfill({
        json: {
          data: [
            {
              ...cluster,
              geom: { type: "MultiPolygon", coordinates: [[ring]] },
            },
          ],
          meta: { ...meta, total: 1, thresholds: { eps_m: 300, minpoints: 8 } },
        },
      }),
    );
    await page.route("**/api/v1/hotspots/0", (route) =>
      route.fulfill({
        json: {
          data: {
            ...cluster,
            category_breakdown: [],
            top_places: [{ id: placeId, name: "Gudeg Uji", rating }],
          },
          meta,
        },
      }),
    );
    await page.route("**/api/v1/places/nearby?*", (route) =>
      route.fulfill({
        json: {
          data: [{ id: placeId, name: "Gudeg Uji", distance_m: 120 }],
        },
      }),
    );
    await page.goto("/hotspot");

    const stats = page.getByRole("region", {
      name: "Ringkasan statistik hotspot",
    });
    await expect(stats).toContainText("1.000");
    await expect(stats).toContainText("0,42 km²");
    await expect(stats.locator("time")).toHaveText("2 Des 2026, 12.01 WIB");
    await expect(
      page.getByRole("link", { name: "Hotspot", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    const label = page.locator(".kd-hotspot-label", { hasText: cluster.label });
    if (width === 1280) {
      const outline = page.locator(
        ".leaflet-hotspot-outlines-pane path.leaflet-interactive",
      );
      await expect(outline).toBeVisible();
      const point = await outline.evaluate((node) => {
        const path = node as SVGPathElement;
        const matrix = path.getScreenCTM();
        if (!matrix) return null;
        for (let offset = 0; offset < path.getTotalLength(); offset += 2) {
          const { x, y } = path
            .getPointAtLength(offset)
            .matrixTransform(matrix);
          if (document.elementFromPoint(x, y) === path) return { x, y };
        }
        return null;
      });
      if (!point)
        throw new Error("Tidak menemukan garis batas yang dapat diklik.");
      await page.mouse.click(point.x, point.y);
    } else {
      // Marker Leaflet menempatkan pusat ikon pada elemen induk berukuran nol.
      await label.getByText(cluster.label, { exact: true }).click();
    }

    const panel = page.getByRole("region", { name: cluster.label });
    await expect(
      panel.getByRole("heading", { name: cluster.label }),
    ).toBeFocused();
    await expect(panel).toContainText("173,8 POI/km²");
    await expect(
      panel.getByRole("link", { name: /Gudeg Uji/ }),
    ).toHaveAttribute("href", `/place/${placeId}`);
    const request = page.waitForRequest((candidate) =>
      candidate.url().includes("/api/v1/places/nearby?"),
    );
    await panel
      .getByRole("button", { name: "Lihat 20 tempat di sini" })
      .click();
    const { searchParams } = new URL((await request).url());
    expect(Object.fromEntries(searchParams)).toMatchObject({
      lat: String(centroid.lat),
      lng: String(centroid.lng),
      radius: "1000",
      limit: "20",
    });
    await expect(
      panel.getByRole("region", { name: "Dalam 1 km dari pusat klaster" }),
    ).toContainText("120 m");
    await panel.getByRole("button", { name: "Tutup rincian klaster" }).click();
    await expect(panel).toHaveCount(0);
    await expect(page.getByLabel("Pilih klaster")).toBeFocused();
  });
}

test("menampilkan status kosong ketika analisis belum tersedia", async ({
  page,
}) => {
  await page.route("**/api/v1/stats/summary", (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.route("**/api/v1/hotspots?limit=250", (route) =>
    route.fulfill({ status: 503 }),
  );
  await page.goto("/hotspot");
  await expect(
    page.getByText("Analisis hotspot belum tersedia."),
  ).toBeVisible();
  await expect(
    page.getByText("Analisis hotspot belum dijalankan."),
  ).toBeVisible();
});

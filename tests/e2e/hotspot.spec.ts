import { expect, test } from "./authenticated";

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
        data: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              id: "sel-uji",
              geometry: { type: "Polygon", coordinates: [ring] },
              properties: {
                poi_count: 15,
                dominant_category: "restoran",
                class: "hotspot",
              },
            },
          ],
        },
        meta: {
          ...meta,
          cell_size_m: 500,
          thresholds: { p10: 0, p25: 0, p75: 3, p90: 10 },
          total: 1,
          returned: 1,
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
            {
              ...cluster,
              cluster_id: 1,
              label: "Kawasan Lebih Renggang",
              centroid: { lat: -7.7905, lng: 110.3745 },
              poi_count: 30,
              density_per_km2: 36,
              geom: { type: "MultiPolygon", coordinates: [[ring]] },
            },
          ],
          meta: { ...meta, total: 2, thresholds: { eps_m: 300, minpoints: 8 } },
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
          data: [
            {
              id: placeId,
              name: "Gudeg Uji",
              distance_m: 120,
              ...centroid,
              category,
            },
          ],
        },
      }),
    );
    await page.goto("/hotspot");

    await page.getByText("Ringkasan peta", { exact: true }).click();
    const stats = page.getByRole("region", {
      name: "Ringkasan statistik hotspot",
    });
    await expect(stats).toContainText("1.000");
    await expect(stats).toContainText("0,42 km²");
    await expect(stats.locator("time")).toHaveText("2 Des 2026, 12.01 WIB");
    await expect(
      page.getByRole("link", { name: "Eksplorasi", exact: true }),
    ).toHaveAttribute("aria-current", "page");

    await page.getByText("Ringkasan peta", { exact: true }).click();
    const legend = page.getByText("Kepadatan per sel 500 m", { exact: true });
    await expect(legend).toHaveCount(0);

    const label = page.locator(".kd-hotspot-label", { hasText: cluster.label });
    const circles = page.locator(
      ".leaflet-hotspot-circles-pane path.leaflet-interactive",
    );
    await expect(circles).toHaveCount(2);
    await expect(circles.first()).toHaveAttribute("fill", "#fde68a");
    await expect(circles.last()).toHaveAttribute("fill", "#a83a16");
    await expect(circles.last()).toHaveAttribute("d", /a24,24/);
    await expect(label).toHaveCount(0);
    await circles.last().click({ position: { x: 24, y: 8 } });
    await expect(label.getByText(cluster.label, { exact: true })).toBeVisible();

    const panel = page.getByRole("region", { name: cluster.label });
    await expect(
      panel.getByRole("heading", { name: cluster.label }),
    ).toBeFocused();
    await expect(panel).toContainText("73");
    await expect(panel).toContainText("Restoran");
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
    await panel.getByRole("button", { name: "Tutup rincian kawasan" }).click();
    await expect(panel).toHaveCount(0);
    await expect(page.getByLabel("Pilih kawasan")).toBeFocused();

    const listToggle = page.getByText("Daftar kawasan", { exact: true });
    await listToggle.focus();
    await page.keyboard.press("Enter");
    await page
      .getByRole("button", { name: cluster.label, exact: true })
      .press("Enter");
    await expect(
      panel.getByRole("heading", { name: cluster.label }),
    ).toBeFocused();
    await panel.getByRole("button", { name: "Tutup rincian kawasan" }).click();
    await listToggle.click();

    await page.getByText("Tampilan peta", { exact: true }).click();
    const layers = page.getByRole("group", { name: "Layer peta" });
    const markers = layers.getByRole("button", { name: "Marker" });
    const grid = layers.getByRole("button", { name: "Kepadatan" });
    const hotspots = layers.getByRole("button", { name: "Hotspot" });
    const pin = page.getByRole("button", { name: "Gudeg Uji — Restoran" });
    await expect(markers).toHaveAttribute("aria-pressed", "false");
    await expect(grid).toHaveAttribute("aria-pressed", "false");
    await grid.click();
    await markers.press("Space");
    await expect(pin).toBeVisible();
    for (const button of [markers, grid, hotspots]) {
      await expect(button).toHaveAttribute("aria-pressed", "true");
      expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    // Pin dan lingkaran kawasan berada pada koordinat yang sama.
    const pinBox = await pin.boundingBox();
    if (!pinBox) throw new Error("Marker belum terlihat.");
    const pinIsOnTop = await pin.evaluate(
      (node, { x, y, width, height }) =>
        node.contains(document.elementFromPoint(x + width / 2, y + height / 2)),
      pinBox,
    );
    expect(pinIsOnTop).toBe(true);

    await grid.click();
    await expect(legend).toHaveCount(0);
    await expect(pin).toBeVisible();
    await grid.click();
    await expect(legend).toBeVisible();
    await legend.click();

    await hotspots.click();
    await expect(label).toHaveCount(0);
    await expect(circles).toHaveCount(0);
    await expect(pin).toBeVisible();
    await hotspots.click();
    await expect(circles).toHaveCount(2);

    await markers.click();
    await expect(pin).toHaveCount(0);
    await expect(grid).toHaveAttribute("aria-pressed", "true");
    await expect(hotspots).toHaveAttribute("aria-pressed", "true");

    if (width === 1280) {
      const map = page.locator(".leaflet-container");
      const box = await map.boundingBox();
      if (!box) throw new Error("Peta belum terlihat.");
      await page.mouse.click(
        box.x + box.width / 2 + 70,
        box.y + box.height / 2 + 40,
      );
      await expect(page.getByRole("tooltip")).toContainText("15 tempat makan");
    }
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
  await page.getByText("Ringkasan peta", { exact: true }).click();
  await expect(page.getByText("Ringkasan peta belum tersedia.")).toBeVisible();
  await expect(
    page.getByText("Peta kawasan kuliner belum bisa dimuat."),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Baca metode analisis" }),
  ).toHaveCount(0);
});

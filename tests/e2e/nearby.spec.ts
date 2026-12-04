import { expect, test } from "./authenticated";

// Smoke test M2: peta + daftar terdekat + sinkronisasi marker ↔ kartu (PRD F1–F2).
const YOGYAKARTA = { latitude: -7.7942, longitude: 110.3695 };

test.use({ geolocation: YOGYAKARTA, permissions: ["geolocation"] });

test("menampilkan peta, daftar terdekat, dan marker yang tersinkron", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/terdekat");

  await expect(
    page.getByRole("heading", { name: "Tempat makan terdekat" }),
  ).toBeVisible();

  // Data dari /api/v1/places/nearby (butuh Supabase; beri waktu cold start).
  await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
    timeout: 30_000,
  });

  const markers = page.locator(".leaflet-marker-icon");
  await expect(markers.first()).toBeVisible();

  // Klik kartu pertama → pin terkait aktif.
  await page.getByRole("listitem").first().getByRole("button").first().click();
  await expect(page.locator(".kd-marker--active")).toHaveCount(1);

  // Lokasi perangkat menjadi pusat pencarian. Halo digambar di Canvas Leaflet.
  await page.getByRole("button", { name: "Gunakan lokasi saya" }).click();
  await expect(page).toHaveURL(/lat=-7\.79420&lng=110\.36950/);
  await page.getByRole("button", { name: "Marker", exact: true }).click();
  await expect(page.locator(".leaflet-marker-pane .kd-marker")).toHaveCount(0);
  await expect(
    page.locator(".leaflet-user-location-pane canvas"),
  ).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test.describe("mobile 360px", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("peta dan daftar tetap dapat dipakai", async ({ page }) => {
    await page.goto("/terdekat");
    await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("listitem").first()).toBeVisible();
    await expect(page.locator(".leaflet-container")).toBeHidden();
    await page.getByRole("button", { name: "Lihat peta" }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();

    // Target sentuh tombol lokasi ≥ 44 px (DESIGN §6).
    const box = await page
      .getByRole("button", { name: "Gunakan lokasi saya" })
      .boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

test("filter kategori dan buka-sekarang tersimpan di URL", async ({ page }) => {
  await page.goto("/terdekat");
  await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
    timeout: 30_000,
  });

  await page.getByRole("button", { name: "Filter", exact: true }).click();
  const kafeChip = page.getByRole("button", { name: /^Kafe/ });
  await kafeChip.click();
  await expect(kafeChip).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/categories=kafe/);
  await expect(page.getByRole("listitem").first()).toContainText("Kafe", {
    timeout: 30_000,
  });

  const openChip = page.getByRole("button", { name: /Buka sekarang/ });
  await openChip.click();
  await expect(page).toHaveURL(/open=1/);
});

test("memulihkan filter dari URL", async ({ page }) => {
  await page.goto(
    "/?lat=-7.79560&lng=110.36950&radius=2000&categories=kafe&open=1",
  );

  await expect(page).toHaveURL(/\/terdekat\?.*radius=2000/, {
    timeout: 15_000,
  });
  await expect(page.getByRole("button", { name: /^Kafe/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.getByRole("button", { name: /Buka sekarang/ }),
  ).toHaveAttribute("aria-pressed", "true");
});

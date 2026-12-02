import { expect, test } from "@playwright/test";

// Smoke test M2: peta + daftar terdekat + sinkronisasi marker ↔ kartu (PRD F1–F2).
const YOGYAKARTA = { latitude: -7.7956, longitude: 110.3695 };

test.use({ geolocation: YOGYAKARTA, permissions: ["geolocation"] });

test("menampilkan peta, daftar terdekat, dan marker yang tersinkron", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/");

  await expect(
    page.getByRole("heading", { name: "Tempat makan terdekat" })
  ).toBeVisible();

  // Data dari /api/v1/places/nearby (butuh Supabase; beri waktu cold start).
  await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
    timeout: 30_000,
  });

  const markers = page.locator(".leaflet-marker-icon");
  await expect(markers.first()).toBeVisible();

  // Klik kartu pertama → pin terkait aktif.
  await page.getByRole("listitem").first().getByRole("button").click();
  await expect(page.locator(".kd-marker--active")).toHaveCount(1);

  // Tombol lokasi → halo pengguna muncul.
  await page.getByRole("button", { name: "Gunakan lokasi saya" }).click();
  await expect(page.locator(".kd-user-dot")).toBeVisible();

  expect(pageErrors).toEqual([]);
});

test.describe("mobile 360px", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("peta dan daftar tetap dapat dipakai", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await expect(page.getByRole("listitem").first()).toBeVisible();

    // Target sentuh tombol lokasi ≥ 44 px (DESIGN §6).
    const box = await page
      .getByRole("button", { name: "Gunakan lokasi saya" })
      .boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

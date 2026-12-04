import { expect, test } from "@playwright/test";

// Smoke test M2-09: halaman detail tempat + gerbang favorit (PRD F5).
const YOGYAKARTA = { latitude: -7.7956, longitude: 110.3695 };

test.use({ geolocation: YOGYAKARTA, permissions: ["geolocation"] });

test("membuka detail tempat dari kartu daftar", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/terdekat");
  await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
    timeout: 30_000,
  });

  const firstCard = page.getByRole("listitem").first();
  const name = (
    await firstCard.locator("button span.truncate").first().textContent()
  )?.trim();
  expect(name).toBeTruthy();

  await firstCard.getByRole("link", { name: /^Lihat detail/ }).click();

  await expect(page).toHaveURL(/\/place\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name!);
  await expect(
    page.getByRole("heading", { name: "Jadwal buka" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lokasi" })).toBeVisible();

  const routeLink = page.getByRole("link", { name: "Rute" });
  await expect(routeLink).toHaveAttribute("href", /google\.com\/maps\/dir/);

  // Mini-map Leaflet dimuat dinamis (bukan SSR).
  await expect(page.locator(".leaflet-container")).toBeVisible({
    timeout: 30_000,
  });

  await expect(
    page.getByRole("link", { name: "Kembali ke peta" }),
  ).toHaveAttribute("href", "/terdekat");

  expect(pageErrors).toEqual([]);
});

test("favorit dan ulasan membawa posisi halaman detail ke Masuk", async ({
  page,
}) => {
  await page.goto("/terdekat");
  await expect(page.getByText(/\d+ tempat dalam/)).toBeVisible({
    timeout: 30_000,
  });

  const firstCard = page.getByRole("listitem").first();
  await expect(
    firstCard.getByRole("link", { name: /Simpan .* ke favorit/ }),
  ).toHaveAttribute("href", /^\/masuk\?next=%2Fplace%2F/);
  await firstCard.getByRole("link", { name: /^Lihat detail/ }).click();
  await expect(page).toHaveURL(/\/place\//, { timeout: 15_000 });

  const detail = new URL(page.url());
  detail.search = "lat=-7.7956&lng=110.3695&review_page=2";
  await page.goto(detail.href);
  const destination = `${detail.pathname}${detail.search}`;

  const review = page.getByRole("link", { name: "Masuk untuk menulis ulasan" });
  await expect(review).toBeVisible();
  const reviewHref = new URL((await review.getAttribute("href"))!, detail);
  expect(reviewHref.searchParams.get("next")).toBe(
    `${destination}#reviews-heading`,
  );

  const favorite = page
    .getByRole("main")
    .getByRole("link", { name: /Simpan .* ke favorit/ });
  await favorite.click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/masuk" && url.searchParams.get("next") === destination,
    { timeout: 15_000 },
  );
  await expect(page.getByRole("heading", { name: "Masuk" })).toBeVisible();
  await expect(page.getByLabel("Kata sandi")).toBeVisible();
});

test("id tidak valid menampilkan 404 dengan tautan kembali", async ({
  page,
}) => {
  const response = await page.goto("/place/bukan-uuid");
  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { name: "Tempat tidak ditemukan" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Kembali ke peta" }),
  ).toHaveAttribute("href", "/terdekat");
});

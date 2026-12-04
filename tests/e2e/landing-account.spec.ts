import { expect, test } from "./authenticated";

test("sesi membuka navigasi, lokasi dan kategori; keluar kembali ke beranda publik", async ({
  page,
}) => {
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: -7.79, longitude: 110.37 });
  const navigation = page.getByRole("navigation", { name: "Navigasi utama" });
  for (const label of ["Terdekat", "Eksplorasi", "Tersimpan"]) {
    await expect(
      navigation.getByRole("link", { name: label, exact: true }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Daftar", exact: true }),
  ).toHaveCount(0);

  await page.getByRole("link", { name: "Cari kuliner terdekat" }).click();
  await expect(page).toHaveURL(/\/terdekat\?.*lat=-7\.79000/, {
    timeout: 15_000,
  });
  await page.getByRole("link", { name: "KulinerDekat, beranda" }).click();
  await page.getByRole("link", { name: "Kedai kopi" }).click();
  await expect(page).toHaveURL(/\/terdekat\?.*categories=kafe/);
  await expect(
    page.getByRole("button", { name: "Kafe", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#radius")).toHaveCount(0);

  await page.locator('summary[aria-label="Menu akun"]').click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.search);
  await expect(navigation).toHaveCount(0);
});

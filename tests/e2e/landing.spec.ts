import { expect as baseExpect, test } from "@playwright/test";

const expect = baseExpect.configure({ timeout: 15_000 });

for (const width of [360, 1280]) {
  test(`beranda menawarkan akses akun kepada tamu pada lebar ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 810 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Makan enak, nggak harus jauh." }),
    ).toBeVisible();
    await expect(
      page.getByRole("img", { name: /Sepiring gudeg Jogja/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "Masuk", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Daftar", exact: true }),
    ).toBeVisible();

    await expect(
      page
        .getByRole("contentinfo")
        .getByRole("link", { name: "Tentang KulinerDekat" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("heading", { name: "Tentang KulinerDekat" }),
    ).toHaveCount(0);

    const options = [
      ["Cari kuliner terdekat", "/terdekat?locate=1"],
      ["Lihat kawasan kuliner", "/hotspot"],
      ["Buka peta kuliner", "/hotspot"],
      ["Kedai kopi", "/terdekat?categories=kafe"],
    ] as const;
    for (const [label, destination] of options) {
      const href = await page
        .getByRole("link", { name: label })
        .getAttribute("href");
      const login = new URL(href ?? "", page.url());
      expect(login.pathname).toBe("/masuk");
      expect(login.searchParams.get("next")).toBe(destination);
    }

    await page.getByRole("link", { name: "Cari kuliner terdekat" }).click();
    await expect(
      page.getByRole("heading", { name: "Masuk", exact: true }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Buat akun" }).click();
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/daftar" &&
        url.searchParams.get("next") === "/terdekat?locate=1",
    );
    await page.getByRole("link", { name: "Kembali ke beranda" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/" && !url.search);
  });
}

test("alamat Tentang lama membuka beranda", async ({ page }) => {
  await page.goto("/tentang");
  await expect(page).toHaveURL((url) => url.pathname === "/" && !url.hash);
  await expect(
    page.getByRole("heading", { name: "Makan enak, nggak harus jauh." }),
  ).toBeVisible();
});

test("tautan langsung ke Terdekat dan Eksplorasi memerlukan akun", async ({
  page,
}) => {
  for (const destination of ["/terdekat?categories=kafe&open=1", "/hotspot"]) {
    await page.goto(destination);
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/masuk" &&
        url.searchParams.get("next") === destination,
    );
  }
});

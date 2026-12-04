import { expect, test } from "@playwright/test";

test("landing meminta lokasi melalui CTA dan filter kategori membuka Terdekat", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = navigator.geolocation.getCurrentPosition.bind(
      navigator.geolocation,
    );
    Object.defineProperty(navigator.geolocation, "getCurrentPosition", {
      value: (...args: Parameters<typeof original>) => {
        document.documentElement.dataset.locationRequested = "true";
        original(...args);
      },
    });
  });
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: -7.79, longitude: 110.37 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Makan enak, nggak harus jauh." }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: /Sepiring gudeg Jogja/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Lihat kawasan kuliner" }),
  ).toHaveAttribute("href", "/hotspot");
  await expect(page.locator("html")).not.toHaveAttribute(
    "data-location-requested",
    "true",
  );
  await page.getByRole("link", { name: "Cari kuliner terdekat" }).click();
  await expect(page).toHaveURL(/\/terdekat\?.*lat=-7\.79000/);
  await expect(page.locator("html")).toHaveAttribute(
    "data-location-requested",
    "true",
  );
  await page.getByRole("link", { name: "KulinerDekat, beranda" }).click();
  await page.getByRole("link", { name: "Kedai kopi" }).click();
  await expect(page).toHaveURL(/\/terdekat\?.*categories=kafe/);
  await expect(
    page.getByRole("button", { name: "Kafe", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#radius")).toHaveCount(0);
});

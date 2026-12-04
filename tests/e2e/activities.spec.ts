import { randomUUID } from "node:crypto";

import { expect, test } from "./authenticated";

test("menyimpan dan menghapus favorit dari detail tempat", async ({ page }) => {
  await page.goto("/terdekat");
  await page
    .getByRole("link", { name: /^Lihat detail / })
    .first()
    .click();
  await expect(page).toHaveURL(/\/place\//);

  const save = page.getByRole("button", { name: /^Simpan .* ke favorit$/ });
  const remove = page.getByRole("button", { name: /^Hapus .* dari favorit$/ });
  await expect(save).toBeEnabled();
  await save.click();
  await expect(remove).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByText("Disimpan ke favorit.", { exact: true }),
  ).toBeVisible();
  await remove.click();
  await expect(save).toHaveAttribute("aria-pressed", "false");
});

test("memilih rating dan mengirim ulasan melalui form", async ({ page }) => {
  await page.goto("/terdekat");
  await page
    .getByRole("link", { name: /^Lihat detail / })
    .first()
    .click();
  await expect(page).toHaveURL(/\/place\//);
  // Kiriman dicegat agar review uji tidak tampil pada restoran sungguhan.
  await page.route("**/api/v1/places/*/reviews", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    expect(route.request().postDataJSON()).toEqual({
      rating: 4,
      body: "Ulasan uji",
    });
    await route.fulfill({
      status: 201,
      json: { data: { id: randomUUID(), rating: 4, body: "Ulasan uji" } },
    });
  });
  const rating = page.getByRole("radio", { name: "Beri 4 dari 5 bintang" });
  await rating.focus();
  await rating.press("Space");
  await expect(rating).toBeChecked();
  await page.getByLabel("Tulis ulasan").fill("Ulasan uji");
  await page.getByRole("button", { name: "Kirim ulasan" }).click();
  await expect(
    page.getByRole("button", { name: "Perbarui ulasan" }),
  ).toBeVisible();
});

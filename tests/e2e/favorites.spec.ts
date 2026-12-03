import { expect, test } from "@playwright/test";

test("tamu dialihkan ke Masuk dengan tujuan daftar favorit yang sama", async ({
  page,
}) => {
  await page.goto("/favorit?offset=20");
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/masuk" &&
      url.searchParams.get("next") === "/favorit?offset=20",
  );
  await expect(
    page.getByRole("heading", { name: "Masuk", exact: true }),
  ).toBeVisible();
});

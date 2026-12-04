import { expect, test as base } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, run) => {
    const email = process.env.E2E_ACCOUNT_EMAIL;
    const password = process.env.E2E_ACCOUNT_PASSWORD;
    if (!email || !password) {
      base.skip(true, "Isi E2E_ACCOUNT_EMAIL dan E2E_ACCOUNT_PASSWORD.");
      return;
    }
    await page.goto("/masuk");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Kata sandi").fill(password);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(
      page.getByRole("navigation", { name: "Navigasi utama" }),
    ).toBeVisible({ timeout: 15_000 });
    await run(page);
  },
});

export { expect };

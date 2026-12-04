import { expect, test } from "@playwright/test";

import { expectAccessible } from "./audit-axe";

for (const width of [360, 1280]) {
  test(`audit aksesibilitas beranda dan daftar pada ${width} px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const route of ["/", "/daftar"]) {
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectAccessible(page);
    }
  });
}

test("beranda menampilkan status ketika jaringan terputus dan pulih", async ({
  page,
}) => {
  await page.goto("/");
  await page.context().setOffline(true);
  const status = page.getByRole("status").filter({ hasText: /sedang offline/ });
  await expect(status).toBeVisible();
  await page.context().setOffline(false);
  await expect(status).toHaveCount(0);
});

import { expect, test } from "@playwright/test";

test("daftar langsung membuka filter Kafe pilihan pengunjung", async ({
  page,
}) => {
  const email = process.env.E2E_SIGNUP_EMAIL;
  const password = process.env.E2E_SIGNUP_PASSWORD;
  test.skip(
    !email || !password,
    "Gunakan email sekali pakai dan kata sandi uji pendaftaran.",
  );
  if (!email || !password) return;
  await page.goto("/");
  await page.getByRole("link", { name: "Kedai kopi" }).click();
  await page.getByRole("link", { name: "Buat akun" }).click();
  await expect(page.getByRole("heading", { name: "Daftar" })).toBeVisible();
  const emailField = page.getByLabel("Email", { exact: true });
  await emailField.pressSequentially(email, { delay: 25 });
  await page.getByLabel("Kata sandi").fill(password);
  await expect(emailField).toHaveValue(email);
  await page.getByRole("button", { name: "Daftar", exact: true }).click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === "/terdekat" &&
      url.searchParams.get("categories") === "kafe",
    { timeout: 15_000 },
  );
  await expect(
    page.getByRole("navigation", { name: "Navigasi utama" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Kafe", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});

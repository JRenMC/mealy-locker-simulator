import { test, expect } from "@playwright/test";

test("store, reject wrong unlock, clear, and unlock with the same credential", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  for (const digit of "1234567890") await page.getByRole("button", { name: `Digit ${digit}` }).click();
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.getByText("Occupied", { exact: true })).toBeVisible();

  for (const digit of "0987654321") await page.getByRole("button", { name: `Digit ${digit}` }).click();
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.getByText("q_err_o", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("Occupied", { exact: true })).toBeVisible();

  for (const digit of "1234567890") await page.getByRole("button", { name: `Digit ${digit}` }).click();
  await page.getByRole("button", { name: "Enter" }).click();
  await expect(page.getByText("Vacant", { exact: true })).toBeVisible();

  await page.waitForLoadState("networkidle");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Locker simulator" })).toBeVisible();
});

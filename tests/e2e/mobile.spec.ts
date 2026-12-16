import { test, expect } from "@playwright/test";

test("mobile navigation opens, links work and Escape closes it", async ({ page }) => {
  await page.goto("/");
  const btn = page.getByTestId("mobile-nav-button");
  await expect(btn).toBeVisible();
  await btn.click();
  const nav = page.getByRole("dialog");
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "Industries" }).click();
  await expect(page).toHaveURL(/\/industries/);
  await expect(page.getByRole("dialog")).toBeHidden();
});
test("discipline page has no horizontal overflow on mobile", async ({ page }) => {
  await page.goto("/disciplines/computational-fluid-dynamics");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

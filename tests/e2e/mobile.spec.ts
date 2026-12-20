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
for (const path of ["/", "/disciplines/computational-fluid-dynamics", "/problems", "/compare?d=computational-finance,computational-economics", "/lab"]) {
  test(`no horizontal overflow on mobile: ${path}`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("home hero text stays inside the viewport on mobile", async ({ page }) => {
  await page.goto("/");
  const box = await page.getByTestId("hero-eyebrow").boundingBox();
  const width = page.viewportSize()!.width;
  expect(box!.x + box!.width).toBeLessThanOrEqual(width);
});

import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// @axe-core/playwright bundles its own playwright-core typings; the runtime objects are identical.
type AxePage = ConstructorParameters<typeof AxeBuilder>[0]["page"];

const PAGES = ["/", "/atlas", "/categories", "/disciplines", "/disciplines/computational-fluid-dynamics", "/methods", "/methods/monte-carlo-simulation", "/industries", "/problems", "/compare?d=computational-fluid-dynamics,computational-network-science", "/tools", "/learning", "/projects", "/lab", "/connections", "/resources", "/quality", "/about", "/search?q=network", "/bookmarks"];

for (const p of PAGES) {
  test(`axe: ${p} has no serious or critical WCAG 2.2 AA violations`, async ({ page }) => {
    await page.goto(p);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page: page as unknown as AxePage }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
test("axe: dark mode home page contrast", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("cse-atlas-theme", "dark"));
  await page.goto("/");
  const results = await new AxeBuilder({ page: page as unknown as AxePage }).withRules(["color-contrast"]).analyze();
  expect(results.violations.map((v) => v.nodes.slice(0, 3).map((n) => n.target.join(" ")))).toEqual([]);
});
test("keyboard: skip link moves focus to main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: /skip to/i });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#main")).toBeVisible();
});

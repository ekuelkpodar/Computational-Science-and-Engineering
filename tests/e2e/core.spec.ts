import { test, expect } from "@playwright/test";

test.describe("home", () => {
  test("renders hero, live statistics and primary sections", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Explore the Computational Sciences" })).toBeVisible();
    const stats = page.getByTestId("live-stats");
    await expect(stats).toBeVisible();
    await expect(stats).toContainText(/Disciplines/i);
    await expect(page.getByTestId("hero-search")).toContainText("Search disciplines, methods, industries, tools or problems...");
  });
  test("statistics match the API (computed, not hard-coded)", async ({ page, request }) => {
    const api = await (await request.get("/api/v1/statistics")).json();
    await page.goto("/");
    await expect(page.getByTestId("live-stats")).toContainText(api.data.counts.disciplines.toLocaleString("en-US"));
  });
});

test.describe("navigation and directories", () => {
  test("categories → category → discipline", async ({ page }) => {
    await page.goto("/categories");
    await expect(page.getByTestId("category-grid").locator("a")).toHaveCount(40);
    await page.getByTestId("category-grid").locator("a").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const firstDiscipline = page.getByTestId("category-disciplines").locator("a").first();
    if (await firstDiscipline.count()) {
      await firstDiscipline.click();
      await expect(page.getByRole("tablist")).toBeVisible();
    }
  });
  test("discipline page has tabs, verification badge and references", async ({ page }) => {
    await page.goto("/disciplines/computational-fluid-dynamics");
    await expect(page.getByRole("heading", { level: 1, name: /Computational fluid dynamics/i })).toBeVisible();
    await expect(page.getByTestId("verification-badge").first()).toBeVisible();
    await page.getByRole("tab", { name: /References/ }).click();
    await expect(page.getByRole("tabpanel")).toContainText(/Ferziger|Versteeg|Patankar/);
  });
  test("discipline directory filters by text and facet with URL state", async ({ page }) => {
    await page.goto("/disciplines");
    const total = Number((await page.getByTestId("disciplines-count").textContent())!.replace(/,/g, ""));
    await page.getByTestId("disciplines-filter").fill("fluid");
    await expect.poll(async () => Number((await page.getByTestId("disciplines-count").textContent())!.replace(/,/g, ""))).toBeLessThan(total);
    await expect(page).toHaveURL(/q=fluid/);
  });
  test("reclassified taxonomy items redirect to their canonical record", async ({ page }) => {
    await page.goto("/disciplines/monte-carlo-methods");
    await expect(page).toHaveURL(/\/methods\/monte-carlo-simulation/);
  });
  test("unknown pages show a helpful 404", async ({ page }) => {
    const res = await page.goto("/disciplines/does-not-exist-xyz");
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/isn’t in the atlas yet/)).toBeVisible();
  });
});

test.describe("search", () => {
  test("Ctrl+K opens the palette and finds CFD by acronym", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    const input = page.getByTestId("palette-input");
    await expect(input).toBeFocused();
    await input.fill("CFD");
    await expect(page.getByRole("option").first()).toContainText(/fluid dynamics/i);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/disciplines\/computational-fluid-dynamics/);
  });
  test("full search page with type tabs", async ({ page }) => {
    await page.goto("/search?q=network");
    await expect(page.getByTestId("search-results").locator("li").first()).toBeVisible();
    await expect(page.getByRole("tab", { name: /All \(/ })).toBeVisible();
  });
});

test.describe("problem finder", () => {
  test("explains recommendations for a natural-language problem", async ({ page }) => {
    await page.goto("/problems");
    await page.getByTestId("problem-input").fill("How do I optimize truck deliveries?");
    const results = page.getByTestId("problem-results");
    await expect(results).toContainText(/route|delivery|routing/i);
    await expect(results).toContainText(/Matched/i);
  });
});

test.describe("compare", () => {
  test("compares two disciplines side by side", async ({ page }) => {
    await page.goto("/compare?d=computational-fluid-dynamics,computational-network-science");
    await expect(page.getByTestId("comparison")).toBeVisible();
    await expect(page.getByTestId("comparison")).toContainText(/fluid dynamics/i);
  });
});

test.describe("knowledge graph", () => {
  test("loads progressively and offers an accessible list view", async ({ page }) => {
    await page.goto("/graph");
    await expect(page.getByTestId("graph-explorer")).toBeVisible();
    await page.getByRole("button", { name: /List view/ }).click();
    const rows = page.getByTestId("graph-list").locator("tbody tr");
    await expect(rows.first()).toBeVisible();
    expect(await rows.count()).toBeLessThanOrEqual(400);
  });
});

test.describe("bookmarks, progress and theme", () => {
  test("bookmark persists to the bookmarks page", async ({ page }) => {
    await page.goto("/methods/monte-carlo-simulation");
    await page.getByTestId("bookmark-button").first().click();
    await page.goto("/bookmarks");
    await expect(page.getByTestId("bookmark-list")).toContainText(/Monte Carlo/i);
  });
  test("learning path progress is tracked", async ({ page }) => {
    await page.goto("/learning");
    await page.getByTestId("paths-grid").locator("a").first().click();
    await page.getByTestId("path-progress").getByRole("checkbox").first().check();
    await expect(page.getByTestId("progress-count")).toContainText("1");
  });
  test("dark mode toggles and persists", async ({ page }) => {
    await page.goto("/");
    const before = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    await page.getByTestId("theme-toggle").click();
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(!before);
  });
});

test.describe("lab", () => {
  test("lists demonstrations and runs one", async ({ page }) => {
    await page.goto("/lab");
    const cards = page.getByTestId("lab-grid").locator("a");
    expect(await cards.count()).toBeGreaterThanOrEqual(12);
    await cards.first().click();
    await expect(page.getByTestId("demo-host")).toBeVisible();
  });
});

test.describe("API", () => {
  test("index, OpenAPI, list, detail, relationships and exports", async ({ request }) => {
    const idx = await (await request.get("/api/v1")).json();
    expect(idx.data.openapi).toBe("/api/v1/openapi.json");
    const oa = await (await request.get("/api/v1/openapi.json")).json();
    expect(oa.openapi).toBe("3.1.0");
    const list = await (await request.get("/api/v1/disciplines?pageSize=5&sort=name&fields=id,name")).json();
    expect(list.data).toHaveLength(5);
    expect(list.meta.total).toBeGreaterThan(5);
    const one = await (await request.get("/api/v1/disciplines/computational-fluid-dynamics?expand=relationships")).json();
    expect(one.data.relationships.length).toBeGreaterThan(0);
    const missing = await request.get("/api/v1/disciplines/nope-nope");
    expect(missing.status()).toBe(404);
    for (const f of ["csv", "jsonld", "graphml", "markdown", "turtle"]) {
      const r = await request.get(`/api/v1/export?format=${f}&collection=methods`);
      expect(r.status(), f).toBe(200);
      expect((await r.text()).length, f).toBeGreaterThan(100);
    }
    const m = await (await request.get("/api/v1/match?q=detect%20unusual%20transactions")).json();
    expect(m.data.matches.length).toBeGreaterThan(0);
  });
});

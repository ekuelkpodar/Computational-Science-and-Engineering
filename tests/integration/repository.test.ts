/**
 * Repository contract tests — the same assertions run against MODE 1 (static JSON, default)
 * and MODE 2 (PostgreSQL, when DATA_MODE=postgres and DATABASE_URL point at a seeded database).
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getRepository } from "@/lib/repository";

const hasKb = fs.existsSync(path.join(__dirname, "../../generated/kb.json"));
const pg = process.env.DATA_MODE === "postgres";

describe.skipIf(!hasKb && !pg)(`repository contract (${pg ? "postgres" : "static"})`, () => {
  const repo = getRepository();
  it("reports its mode", () => expect(repo.mode).toBe(pg ? "postgres" : "static"));
  it("computes statistics consistent with collections", async () => {
    const [s, d] = await Promise.all([repo.statistics(), repo.all("disciplines")]);
    expect(s.counts.disciplines).toBe(d.length);
    expect(s.counts.categories).toBe(40);
  });
  it("looks up by slug and id", async () => {
    const d = await repo.bySlug("disciplines", "computational-fluid-dynamics");
    expect(d?.name).toMatch(/fluid dynamics/i);
    expect(((await repo.byId(d!.id)) as { id: string }).id).toBe(d!.id);
    expect(await repo.bySlug("disciplines", "no-such-discipline")).toBeNull();
  });
  it("resolves typed entity references with hrefs", async () => {
    const refs = await repo.refs(["discipline-computational-fluid-dynamics", "method-monte-carlo-simulation", "missing-id"]);
    expect(refs.map((r) => r.href)).toEqual(["/disciplines/computational-fluid-dynamics", "/methods/monte-carlo-simulation"]);
  });
  it("filters relationships", async () => {
    const rels = await repo.relationships({ anyId: "discipline-computational-fluid-dynamics" });
    expect(rels.length).toBeGreaterThan(0);
    expect(rels.every((r) => r.sourceId === "discipline-computational-fluid-dynamics" || r.targetId === "discipline-computational-fluid-dynamics")).toBe(true);
    const typed = await repo.relationships({ type: "PART_OF", limit: 3 });
    expect(typed.length).toBeLessThanOrEqual(3);
    expect(typed.every((r) => r.relationshipType === "PART_OF")).toBe(true);
  });
  it("resolves taxonomy aliases (reclassified items)", async () => {
    expect(await repo.resolveAlias("discipline", "monte-carlo-methods")).toBe("method-monte-carlo-simulation");
  });
  it("exposes the import mapping", async () => {
    const m = await repo.importMapping();
    expect(m.length).toBeGreaterThanOrEqual(600);
  });
});

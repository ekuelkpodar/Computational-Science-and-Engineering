import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import * as icons from "lucide-react";
import katex from "katex";
import { DEMOS } from "@/lib/simulations/demos";

const root = path.resolve(__dirname, "../../..");
const load = (p: string) => JSON.parse(readFileSync(path.join(root, p), "utf8"));

describe("DEMOS metadata", () => {
  const disciplines = new Set((load("content/taxonomy/taxonomy.json").disciplines as { id: string }[]).map((d) => d.id));
  const methods = new Set((load("content/registry/methods.json") as { id: string }[]).map((d) => d.id));
  const industries = new Set((load("content/registry/industries.json") as { id: string }[]).map((d) => d.id));

  it("has 12 unique demos", () => {
    expect(DEMOS).toHaveLength(12);
    expect(new Set(DEMOS.map((d) => d.slug)).size).toBe(12);
  });
  it.each(DEMOS.map((d) => [d.slug, d] as const))("%s references existing ids and icons", (_slug, d) => {
    for (const id of d.disciplineIds) expect(disciplines.has(id), id).toBe(true);
    for (const id of d.methodIds) expect(methods.has(id), id).toBe(true);
    for (const id of d.industryIds) expect(industries.has(id), id).toBe(true);
    expect((icons as Record<string, unknown>)[d.icon], d.icon).toBeTruthy();
    expect(d.explanation.length).toBeGreaterThanOrEqual(2);
    expect(d.explanation.length).toBeLessThanOrEqual(4);
    expect(d.model.latex.length).toBeGreaterThan(0);
  });
});

describe("DEMOS LaTeX", () => {
  it("every model equation parses with KaTeX", () => {
    for (const d of DEMOS) for (const t of d.model.latex) expect(() => katex.renderToString(t, { throwOnError: true, displayMode: true }), `${d.slug}: ${t}`).not.toThrow();
  });
});

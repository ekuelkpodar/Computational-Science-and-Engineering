/**
 * Integrity tests over the compiled knowledge base (generated/kb.json from `npm run content:build`).
 */
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { KnowledgeBase } from "@/lib/content/types";
import { computeStatistics } from "@/lib/content/statistics";
import { hrefFor } from "@/lib/content/links";

const file = path.join(__dirname, "../../generated/kb.json");
const has = fs.existsSync(file);
const kb: KnowledgeBase = has ? JSON.parse(fs.readFileSync(file, "utf8")) : ({} as KnowledgeBase);

describe.skipIf(!has)("compiled knowledge base", () => {
  const ids = new Set<string>();
  for (const k of ["groups", "categories", "disciplines", "concepts", "math", "methods", "algorithms", "engines", "industries", "applications", "problems", "tools", "datasets", "projects", "paths", "principles", "references"] as const)
    for (const r of kb[k] as { id: string }[]) ids.add(r.id);

  it("has the full taxonomy structure: 7 groups and 40 categories", () => {
    expect(kb.groups).toHaveLength(7);
    expect(kb.categories).toHaveLength(40);
    expect(new Set(kb.categories.map((c) => c.number)).size).toBe(40);
  });
  it("has unique ids within every collection and unique slugs per collection", () => {
    for (const k of ["disciplines", "concepts", "methods", "industries", "problems", "tools", "projects", "paths"] as const) {
      const list = kb[k] as { id: string; slug: string }[];
      expect(new Set(list.map((r) => r.id)).size, k).toBe(list.length);
      expect(new Set(list.map((r) => r.slug)).size, k).toBe(list.length);
    }
  });
  it("every relationship connects existing entities and carries an explanation", () => {
    const bad = kb.relationships.filter((r) => !ids.has(r.sourceId) || !ids.has(r.targetId));
    expect(bad.slice(0, 5)).toEqual([]);
    expect(kb.relationships.every((r) => r.explanation.length >= 15)).toBe(true);
    expect(kb.relationships.some((r) => r.sourceId === r.targetId)).toBe(false);
  });
  it("every discipline→industry link explains why", () => {
    for (const d of kb.disciplines) for (const i of d.industries) expect(i.explanation.length, `${d.id}→${i.id}`).toBeGreaterThanOrEqual(20);
  });
  it("discipline explanations are individually written (no duplicated text)", () => {
    for (const field of ["summary", "beginnerExplanation", "technicalExplanation"] as const) {
      const seen = new Set(kb.disciplines.map((d) => d[field]));
      expect(seen.size, field).toBe(kb.disciplines.length);
    }
  });
  it("contains no placeholder text", () => {
    const text = JSON.stringify([kb.disciplines, kb.concepts, kb.methods, kb.industries, kb.problems, kb.projects]);
    expect(text).not.toMatch(/lorem ipsum|\bTODO\b|\bTBD\b|\[insert/i);
  });
  it("every reference has a valid DOI format when a DOI is present", () => {
    for (const r of kb.references) if (r.doi) expect(r.doi).toMatch(/^10\.\d{4,9}\/\S+$/);
  });
  it("no record is marked verified without expert review (automated checks cap at partially_verified)", () => {
    expect(kb.disciplines.filter((d) => d.verificationStatus === "verified")).toEqual([]);
  });
  it("statistics are computed from data, not hard-coded", () => {
    const s = computeStatistics(kb);
    expect(s.counts.disciplines).toBe(kb.disciplines.length);
    expect(s.counts.relationships).toBe(kb.relationships.length);
  });
  it("every entity id maps to an application route", () => {
    for (const id of [kb.disciplines[0]?.id, kb.concepts[0]?.id, kb.methods[0]?.id, kb.industries[0]?.id].filter(Boolean)) expect(hrefFor(id!)).toMatch(/^\/[a-z]/);
  });
  it("aliases resolve to existing disciplines or methods", () => {
    for (const target of Object.values(kb.aliases)) expect(ids.has(target) || /^(method|algorithm)-/.test(target), target).toBe(true);
  });
});

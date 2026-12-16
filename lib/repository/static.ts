import fs from "node:fs";
import path from "node:path";
import type { KnowledgeBase } from "../content/types";
import { hrefFor } from "../content/links";
import { computeStatistics } from "../content/statistics";
import type { AtlasRepository, Collection, EntityRef, RelationshipFilter } from "./types";

let kbCache: KnowledgeBase | null = null;
let index: Map<string, { id: string; name?: string; title?: string; slug?: string; methodId?: string; industryId?: string; summary?: string; definition?: string; plainDefinition?: string; description?: string }> | null = null;

/** Load generated/kb.json (produced by `npm run content:build`). */
export function loadKnowledgeBase(): KnowledgeBase {
  if (kbCache) return kbCache;
  const file = path.join(process.cwd(), "generated", "kb.json");
  if (!fs.existsSync(file)) throw new Error("generated/kb.json not found — run `npm run content:build` first.");
  kbCache = JSON.parse(fs.readFileSync(file, "utf8")) as KnowledgeBase;
  return kbCache;
}
function getIndex() {
  if (index) return index;
  const kb = loadKnowledgeBase();
  index = new Map();
  for (const key of ["groups", "categories", "disciplines", "concepts", "math", "methods", "algorithms", "engines", "industries", "applications", "problems", "tools", "datasets", "projects", "paths", "principles", "references"] as const) {
    for (const r of kb[key] as { id: string }[]) index.set(r.id, r);
  }
  return index;
}
export function summaryOf(r: Record<string, unknown>): string | undefined {
  return (r.summary ?? r.definition ?? r.plainDefinition ?? r.description ?? r.overview ?? r.purpose) as string | undefined;
}

export function createStaticRepository(): AtlasRepository {
  return {
    mode: "static",
    async statistics() { return computeStatistics(loadKnowledgeBase()); },
    async all<C extends Collection>(c: C) { return loadKnowledgeBase()[c]; },
    async bySlug<C extends Collection>(c: C, slug: string) {
      return ((loadKnowledgeBase()[c] as { slug?: string }[]).find((x) => x.slug === slug) ?? null) as KnowledgeBase[C][number] | null;
    },
    async byId(id: string) { return getIndex().get(id) ?? null; },
    async refs(ids: string[]) {
      const idx = getIndex();
      const out: EntityRef[] = [];
      for (const id of [...new Set(ids)]) {
        const r = idx.get(id);
        if (!r) continue;
        const methodSlug = r.methodId ? (idx.get(r.methodId)?.slug as string | undefined) : undefined;
        const industrySlug = r.industryId ? (idx.get(r.industryId)?.slug as string | undefined) : undefined;
        out.push({ id, type: id.split("-")[0], name: (r.name ?? r.title ?? id) as string, href: hrefFor(id, { methodSlug, industrySlug }), summary: summaryOf(r as Record<string, unknown>) });
      }
      return out;
    },
    async relationships(f: RelationshipFilter) {
      let rels = loadKnowledgeBase().relationships;
      if (f.sourceId) rels = rels.filter((r) => r.sourceId === f.sourceId);
      if (f.targetId) rels = rels.filter((r) => r.targetId === f.targetId);
      if (f.anyId) rels = rels.filter((r) => r.sourceId === f.anyId || r.targetId === f.anyId);
      if (f.type) rels = rels.filter((r) => r.relationshipType === f.type);
      return f.limit ? rels.slice(0, f.limit) : rels;
    },
    async resolveAlias(type: string, slug: string) { return loadKnowledgeBase().aliases[`${type}:${slug}`] ?? null; },
    async importMapping() { return loadKnowledgeBase().importMapping; },
    async buildIssues() { return loadKnowledgeBase().buildIssues; },
  };
}

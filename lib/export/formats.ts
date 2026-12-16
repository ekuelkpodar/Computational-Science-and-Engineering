import type { KnowledgeBase } from "../content/types";
import { toGraphML } from "../graph/algorithms";
import { SITE_URL } from "../site";

/** Export serializers shared by `/api/v1/export` and `npm run content:export`. */
export const EXPORT_FORMATS = ["json", "csv", "jsonld", "graphml", "markdown", "turtle"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
export const CONTENT_TYPES: Record<ExportFormat, string> = {
  json: "application/json; charset=utf-8", csv: "text/csv; charset=utf-8", jsonld: "application/ld+json; charset=utf-8",
  graphml: "application/graphml+xml; charset=utf-8", markdown: "text/markdown; charset=utf-8", turtle: "text/turtle; charset=utf-8",
};
export const EXTENSIONS: Record<ExportFormat, string> = { json: "json", csv: "csv", jsonld: "jsonld", graphml: "graphml", markdown: "md", turtle: "ttl" };

const nameOf = (r: Record<string, unknown>) => String(r.name ?? r.title ?? r.id);
const summaryOf = (r: Record<string, unknown>) => String(r.summary ?? r.definition ?? r.plainDefinition ?? r.description ?? r.overview ?? r.explanation ?? "");

function csvCell(v: unknown): string {
  const s = v == null ? "" : Array.isArray(v) ? v.map((x) => (typeof x === "object" && x && "id" in x ? (x as { id: string }).id : String(x))).join("|") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
/** Flat CSV of records; array cells are pipe-separated, nested objects JSON-encoded. Columns are the union of scalar/array keys. */
export function toCSV(records: Record<string, unknown>[], columns?: string[]): string {
  const cols = columns ?? [...new Set(records.flatMap((r) => Object.keys(r)))].filter((k) => records.some((r) => typeof r[k] !== "object" || Array.isArray(r[k])));
  return [cols.join(","), ...records.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n");
}

const SCHEMA_TYPE: Record<string, string> = { discipline: "DefinedTerm", concept: "DefinedTerm", method: "DefinedTerm", category: "DefinedTermSet", industry: "Thing", problem: "Question", tool: "SoftwareApplication", project: "LearningResource", path: "Course", dataset: "Dataset", math: "DefinedTerm", principle: "DefinedTerm" };
type Entity = { id: string } & Record<string, unknown>;
function entitiesOf(kb: KnowledgeBase, collections: (keyof KnowledgeBase)[]): Entity[] {
  return collections.flatMap((c) => (kb[c] as unknown as Entity[]) ?? []);
}
const DEFAULT_COLLECTIONS: (keyof KnowledgeBase)[] = ["groups", "categories", "disciplines", "concepts", "math", "methods", "industries", "problems", "tools", "datasets", "projects", "paths", "principles"];

export function toJSONLD(kb: KnowledgeBase, collections = DEFAULT_COLLECTIONS) {
  const ents = entitiesOf(kb, collections);
  const ids = new Set(ents.map((e) => e.id));
  const out = new Map<string, Record<string, unknown>>();
  for (const e of ents) {
    const type = e.id.split("-")[0];
    out.set(e.id, { "@id": `${SITE_URL}/id/${e.id}`, "@type": SCHEMA_TYPE[type] ?? "Thing", name: nameOf(e), description: summaryOf(e), "cse:entityType": type, "cse:verificationStatus": e.verificationStatus ?? undefined, keywords: Array.isArray(e.keywords) ? (e.keywords as string[]).join(", ") : undefined });
  }
  for (const r of kb.relationships) {
    if (!ids.has(r.sourceId) || !ids.has(r.targetId)) continue;
    const n = out.get(r.sourceId)!;
    const key = `cse:${r.relationshipType}`;
    ((n[key] ??= []) as unknown[]).push({ "@id": `${SITE_URL}/id/${r.targetId}` });
  }
  return { "@context": { "@vocab": "https://schema.org/", cse: `${SITE_URL}/vocab#` }, "@graph": [...out.values()] };
}

const ttlStr = (s: string) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
export function toTurtle(kb: KnowledgeBase, collections = DEFAULT_COLLECTIONS): string {
  const ents = entitiesOf(kb, collections);
  const ids = new Set(ents.map((e) => e.id));
  const lines = [`@prefix cse: <${SITE_URL}/vocab#> .`, `@prefix id: <${SITE_URL}/id/> .`, "@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .", "@prefix schema: <https://schema.org/> .", ""];
  for (const e of ents) {
    const type = e.id.split("-")[0];
    lines.push(`id:${e.id} a cse:${type[0].toUpperCase()}${type.slice(1)} ;`, `  rdfs:label ${ttlStr(nameOf(e))} ;`, `  schema:description ${ttlStr(summaryOf(e))} .`, "");
  }
  for (const r of kb.relationships) if (ids.has(r.sourceId) && ids.has(r.targetId)) lines.push(`id:${r.sourceId} cse:${r.relationshipType} id:${r.targetId} .`);
  return lines.join("\n");
}

export function toMarkdown(kb: KnowledgeBase): string {
  const out = ["# Computational Science & Engineering Atlas — content export", "", `Generated ${kb.generatedAt}. All content is pending expert review unless marked otherwise.`, ""];
  for (const g of kb.groups) {
    out.push(`## ${g.name}`, "", g.summary ?? "", "");
    for (const c of kb.categories.filter((c) => c.groupId === g.id)) {
      out.push(`### ${String(c.number).padStart(2, "0")}. ${c.name}`, "", c.definition ?? "_Overview pending._", "");
      for (const d of kb.disciplines.filter((d) => d.primaryCategoryId === c.id)) out.push(`- **${d.name}** — ${d.summary} _(${d.verificationStatus.replace(/_/g, " ")})_`);
      out.push("");
    }
  }
  out.push("## Methods", "", ...kb.methods.map((m) => `- **${m.name}** — ${m.definition}`), "", "## Industries", "", ...kb.industries.map((i) => `- **${i.name}** — ${i.overview}`), "");
  return out.join("\n");
}

export function graphMLFor(kb: KnowledgeBase, collections = DEFAULT_COLLECTIONS): string {
  const ents = entitiesOf(kb, collections);
  const ids = new Set(ents.map((e) => e.id));
  return toGraphML(ents.map((e) => ({ id: e.id, label: nameOf(e), type: e.id.split("-")[0] })), kb.relationships.filter((r) => ids.has(r.sourceId) && ids.has(r.targetId)).map((r) => ({ source: r.sourceId, target: r.targetId, rel: r.relationshipType, explanation: r.explanation })));
}

export function serialize(kb: KnowledgeBase, format: ExportFormat, collection?: keyof KnowledgeBase): string {
  const cols = collection ? [collection] : DEFAULT_COLLECTIONS;
  switch (format) {
    case "json": return JSON.stringify(collection ? kb[collection] : Object.fromEntries(cols.map((c) => [c, kb[c]]).concat([["relationships", kb.relationships]])), null, 2);
    case "csv": return toCSV((collection ? kb[collection] : kb.disciplines) as unknown as Record<string, unknown>[]);
    case "jsonld": return JSON.stringify(toJSONLD(kb, cols), null, 2);
    case "graphml": return graphMLFor(kb, cols);
    case "markdown": return toMarkdown(kb);
    case "turtle": return toTurtle(kb, cols);
  }
}

/**
 * Shared content-quality rules used by the per-file checker (for authors)
 * and the full knowledge-base validator (npm run content:validate).
 */
import fs from "node:fs";
import path from "node:path";
import type { ZodType } from "zod";
import * as S from "../../schemas";

export const ROOT = path.resolve(__dirname, "../..");
export const CONTENT = path.join(ROOT, "content");

const readJson = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));

export type Registry = {
  methods: Set<string>; industries: Set<string>; tools: Set<string>; math: Set<string>; engines: Set<string>;
  disciplines: Set<string>; categories: Set<string>; groups: Set<string>;
};
let cached: Registry | null = null;
export function loadRegistry(): Registry {
  if (cached) return cached;
  const ids = (file: string) => new Set<string>(readJson(path.join(CONTENT, "registry", file)).map((x: { id: string }) => x.id));
  const tax = readJson(path.join(CONTENT, "taxonomy", "taxonomy.json"));
  cached = {
    methods: ids("methods.json"), industries: ids("industries.json"), tools: ids("tools.json"), math: ids("mathematics.json"), engines: ids("engines.json"),
    disciplines: new Set(tax.disciplines.map((d: { id: string }) => d.id)),
    categories: new Set(tax.categories.map((c: { id: string }) => c.id)),
    groups: new Set(tax.groups.map((g: { id: string }) => g.id)),
  };
  return cached;
}

export type Kind = "category" | "discipline" | "concept" | "method" | "math" | "engine" | "industry" | "problem" | "tool" | "dataset" | "project" | "path" | "principle" | "group" | "relationship";
export const SCHEMAS: Record<Kind, ZodType> = {
  category: S.categorySchema, discipline: S.disciplineSchema, concept: S.conceptSchema, method: S.methodSchema, math: S.mathSchema,
  engine: S.engineSchema, industry: S.industrySchema, problem: S.problemSchema, tool: S.toolSchema, dataset: S.datasetSchema,
  project: S.projectSchema, path: S.learningPathSchema, principle: S.principleSchema, group: S.groupSchema, relationship: S.relationshipSchema,
};
/** Directory (under content/) → record kind. Files may contain one record or an array of records. */
export const DIRS: Record<string, Kind> = {
  "scientific-groups": "group", categories: "category", disciplines: "discipline", concepts: "concept", methods: "method",
  mathematics: "math", engines: "engine", industries: "industry", problems: "problem", tools: "tool", datasets: "dataset",
  projects: "project", "learning-paths": "path", principles: "principle", relationships: "relationship",
};
export function kindForFile(file: string): Kind | null {
  const rel = path.relative(CONTENT, path.resolve(file)).split(path.sep);
  return DIRS[rel[0]] ?? null;
}

const PLACEHOLDER = /\b(lorem|ipsum|TODO|TBD|FIXME|placeholder|xxx+)\b|\.\.\.$|\[insert/i;
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export type Issue = { level: "error" | "warning"; file: string; id?: string; message: string };

/** Walk every string in a record and report placeholder text. */
function scanPlaceholders(obj: unknown, pathStr: string, out: string[]) {
  if (typeof obj === "string") { if (PLACEHOLDER.test(obj)) out.push(`${pathStr}: placeholder-like text "${obj.slice(0, 60)}"`); }
  else if (Array.isArray(obj)) obj.forEach((v, i) => scanPlaceholders(v, `${pathStr}[${i}]`, out));
  else if (obj && typeof obj === "object") for (const [k, v] of Object.entries(obj)) scanPlaceholders(v, pathStr ? `${pathStr}.${k}` : k, out);
}

/** Collect id-like references in a record grouped by prefix, excluding the record's own id and nested own ids. */
export function collectRefs(obj: unknown, out: string[] = [], key = ""): string[] {
  if (typeof obj === "string") {
    if (key !== "id" && key !== "slug" && key !== "key" && /^(math|method|industry|tool|engine|discipline|category|group|concept|principle|dataset|problem|project|path)-[a-z0-9-]+$/.test(obj)) out.push(obj);
  } else if (Array.isArray(obj)) obj.forEach((v) => collectRefs(v, out, key));
  else if (obj && typeof obj === "object") for (const [k, v] of Object.entries(obj)) collectRefs(v, out, k);
  return out;
}

/** Check one record: schema, placeholders, length guidance, registry references. */
export function checkRecord(kind: Kind, rec: unknown, file: string, knownIds?: Set<string>): Issue[] {
  const issues: Issue[] = [];
  const id = (rec as { id?: string })?.id;
  const res = SCHEMAS[kind].safeParse(rec);
  if (!res.success) {
    for (const e of res.error.issues) issues.push({ level: "error", file, id, message: `schema: ${e.path.join(".")} — ${e.message}` });
    return issues;
  }
  const r = res.data as Record<string, unknown>;
  const ph: string[] = [];
  scanPlaceholders(r, "", ph);
  ph.forEach((m) => issues.push({ level: "error", file, id, message: m }));
  if (kind !== "category" && r.slug && r.id && !(r.id as string).endsWith(r.slug as string)) issues.push({ level: "error", file, id, message: `id "${r.id}" must end with slug "${r.slug}"` });

  if (kind === "discipline") {
    const w = (k: string) => wordCount(r[k] as string);
    if (w("summary") < 12 || w("summary") > 40) issues.push({ level: "warning", file, id, message: `summary has ${w("summary")} words (target 15–30)` });
    if (w("beginnerExplanation") < 40 || w("beginnerExplanation") > 130) issues.push({ level: "warning", file, id, message: `beginnerExplanation has ${w("beginnerExplanation")} words (target 50–100)` });
    if (w("technicalExplanation") < 85 || w("technicalExplanation") > 240) issues.push({ level: "warning", file, id, message: `technicalExplanation has ${w("technicalExplanation")} words (target 100–200)` });
  }

  const reg = loadRegistry();
  const check: Record<string, Set<string> | undefined> = {
    math: reg.math, method: reg.methods, industry: reg.industries, tool: reg.tools, engine: reg.engines, discipline: reg.disciplines, category: reg.categories, group: reg.groups,
  };
  for (const ref of collectRefs(r)) {
    const prefix = ref.split("-")[0];
    const set = check[prefix];
    if (set && !set.has(ref)) issues.push({ level: "error", file, id, message: `unknown ${prefix} reference "${ref}"` });
    else if (!set && knownIds && !knownIds.has(ref)) issues.push({ level: "error", file, id, message: `broken reference "${ref}" (no such record)` });
  }
  return issues;
}

export function readRecords(file: string): unknown[] {
  const data = readJson(file);
  return Array.isArray(data) ? data : [data];
}

export function listContentFiles(dir: string): string[] {
  const abs = path.join(CONTENT, dir);
  if (!fs.existsSync(abs)) return [];
  const out: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith(".json")) out.push(p);
    }
  };
  walk(abs);
  return out.sort();
}

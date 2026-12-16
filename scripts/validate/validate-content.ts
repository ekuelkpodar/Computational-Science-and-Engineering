/**
 * Strict content validation: `npm run content:validate`
 *
 *  - schema, placeholder text, id/slug agreement, registry and cross-file references (lib/validation/rules)
 *  - duplicate ids (across files) and duplicate slugs (within a kind)
 *  - duplicate discipline names / aliases colliding with another discipline
 *  - prerequisite cycles (discipline → discipline / method / math prerequisite graph; learning-path step order)
 *  - duplicate or self-referencing explicit relationships
 *  - discipline→industry links without a substantive explanation
 *  - every registry tool/method/industry has a content record
 *
 * Exits 1 when any error is found; warnings (length guidance etc.) are reported but do not fail.
 * `--json` prints the issue list as JSON; `--quiet` prints only the summary.
 */
import path from "node:path";
import fs from "node:fs";
import { CONTENT, DIRS, checkRecord, listContentFiles, readRecords, type Issue, type Kind } from "../../lib/validation/rules";

const args = new Set(process.argv.slice(2));
const issues: Issue[] = [];
const rel = (f: string) => path.relative(CONTENT, f);
type Rec = { id: string; slug?: string; name?: string; aliases?: string[] } & Record<string, unknown>;
const records: { kind: Kind; file: string; rec: Rec }[] = [];

for (const [dir, kind] of Object.entries(DIRS)) {
  for (const f of listContentFiles(dir)) {
    try { for (const r of readRecords(f)) records.push({ kind, file: f, rec: r as Rec }); }
    catch (e) { issues.push({ level: "error", file: rel(f), message: `invalid JSON: ${(e as Error).message}` }); }
  }
}
// Known ids include nested techniques (algorithm-*) and embedded applications.
const known = new Set<string>();
for (const { rec } of records) {
  if (rec?.id) known.add(rec.id);
  for (const t of (rec.techniques as Rec[] | undefined) ?? []) known.add(t.id);
  for (const a of (rec.applications as Rec[] | undefined) ?? []) if (a && typeof a === "object") known.add(a.id);
}
// 1. per-record checks
for (const { kind, file, rec } of records) for (const i of checkRecord(kind, rec, rel(file), known)) issues.push(i);

// 2. duplicates
const firstFile = new Map<string, string>();
const slugs = new Map<string, string>();
for (const { kind, file, rec } of records) {
  if (!rec?.id || kind === "relationship") continue;
  if (firstFile.has(rec.id)) issues.push({ level: "error", file: rel(file), id: rec.id, message: `duplicate id (also in ${firstFile.get(rec.id)})` });
  else firstFile.set(rec.id, rel(file));
  if (rec.slug) {
    const k = `${kind}:${rec.slug}`;
    if (slugs.has(k) && slugs.get(k) !== rec.id) issues.push({ level: "error", file: rel(file), id: rec.id, message: `duplicate ${kind} slug "${rec.slug}"` });
    slugs.set(k, rec.id);
  }
}
const discNames = new Map<string, string>();
for (const { file, rec } of records.filter((r) => r.kind === "discipline")) {
  for (const n of [rec.name, ...(rec.aliases ?? [])].filter(Boolean).map((s) => String(s).toLowerCase())) {
    const prev = discNames.get(n);
    if (prev && prev !== rec.id) issues.push({ level: "error", file: rel(file), id: rec.id, message: `name/alias "${n}" also used by ${prev}` });
    discNames.set(n, rec.id);
  }
}

// 3. prerequisite cycles among disciplines
const prereq = new Map<string, string[]>();
for (const { rec } of records.filter((r) => r.kind === "discipline")) prereq.set(rec.id, ((rec.prerequisiteIds as string[]) ?? []).filter((p) => p.startsWith("discipline-")));
const state = new Map<string, 1 | 2>();
const cycles: string[][] = [];
const dfs = (n: string, stack: string[]) => {
  state.set(n, 1);
  for (const m of prereq.get(n) ?? []) {
    if (state.get(m) === 1) cycles.push([...stack.slice(stack.indexOf(m)), m]);
    else if (!state.has(m)) dfs(m, [...stack, m]);
  }
  state.set(n, 2);
};
for (const n of prereq.keys()) if (!state.has(n)) dfs(n, [n]);
for (const c of cycles) issues.push({ level: "error", file: "disciplines", message: `prerequisite cycle: ${c.join(" → ")}` });
for (const [id, ps] of prereq) if (ps.includes(id)) issues.push({ level: "error", file: "disciplines", id, message: "discipline lists itself as a prerequisite" });

// 4. explicit relationships
const relKeys = new Set<string>();
for (const { file, rec } of records.filter((r) => r.kind === "relationship")) {
  const r = rec as unknown as { sourceId: string; targetId: string; relationshipType: string };
  if (r.sourceId === r.targetId) issues.push({ level: "error", file: rel(file), id: rec.id, message: "self-referencing relationship" });
  const k = `${r.sourceId}|${r.relationshipType}|${r.targetId}`;
  if (relKeys.has(k)) issues.push({ level: "error", file: rel(file), id: rec.id, message: `duplicate relationship ${k}` });
  relKeys.add(k);
  for (const end of [r.sourceId, r.targetId]) if (!known.has(end) && !/^(discipline|method|tool|industry|math|engine|category|group)-/.test(end)) issues.push({ level: "error", file: rel(file), id: rec.id, message: `relationship endpoint "${end}" does not exist` });
}

// 5. industry explanations must be specific (not a repeated boilerplate sentence)
const explCount = new Map<string, number>();
for (const { rec } of records.filter((r) => r.kind === "discipline")) for (const l of (rec.industries as { explanation: string }[]) ?? []) explCount.set(l.explanation, (explCount.get(l.explanation) ?? 0) + 1);
for (const [e, n] of explCount) if (n > 2) issues.push({ level: "warning", file: "disciplines", message: `industry explanation reused ${n}×: "${e.slice(0, 70)}…"` });

// 6. registry coverage
for (const [reg, dir] of [["tools", "tools"], ["methods", "methods"], ["industries", "industries"], ["mathematics", "mathematics"], ["engines", "engines"]] as const) {
  const ids: string[] = JSON.parse(fs.readFileSync(path.join(CONTENT, "registry", `${reg}.json`), "utf8")).map((x: { id: string }) => x.id);
  const have = new Set(records.filter((r) => DIRS[dir] === r.kind).map((r) => r.rec.id));
  const missing = ids.filter((id) => !have.has(id));
  if (missing.length) issues.push({ level: "warning", file: `registry/${reg}.json`, message: `${missing.length} registry ids without content records: ${missing.slice(0, 8).join(", ")}${missing.length > 8 ? "…" : ""}` });
}

const errors = issues.filter((i) => i.level === "error");
const warnings = issues.filter((i) => i.level === "warning");
if (args.has("--json")) console.log(JSON.stringify(issues, null, 2));
else if (!args.has("--quiet")) for (const i of issues) console.log(`${i.level.toUpperCase().padEnd(7)} ${i.file}${i.id ? ` [${i.id}]` : ""}: ${i.message}`);
const byKind: Record<string, number> = {};
for (const r of records) byKind[r.kind] = (byKind[r.kind] ?? 0) + 1;
console.log(`\nValidated ${records.length} records (${Object.entries(byKind).map(([k, v]) => `${k}: ${v}`).join(", ")}).`);
console.log(`${errors.length} error(s), ${warnings.length} warning(s).`);
process.exit(errors.length ? 1 : 0);

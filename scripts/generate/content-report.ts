/**
 * `npm run content:report` — writes docs/CONTENT_QUALITY_REPORT.md and docs/CONTENT_PROGRESS.md
 * from the compiled knowledge base (runs the build first if generated/kb.json is missing),
 * and keeps the resumable progress file content/progress.json in sync.
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { ROOT } from "../../lib/validation/rules";
import type { KnowledgeBase } from "../../lib/content/types";
import { computeQuality } from "../../lib/content/quality";
import { computeStatistics } from "../../lib/content/statistics";

const kbFile = path.join(ROOT, "generated", "kb.json");
if (!fs.existsSync(kbFile) || process.argv.includes("--rebuild")) execSync("npx tsx scripts/generate/build-content.ts", { cwd: ROOT, stdio: "inherit" });
const kb: KnowledgeBase = JSON.parse(fs.readFileSync(kbFile, "utf8"));
const q = computeQuality(kb);
const s = computeStatistics(kb);
const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : "—");
const today = kb.generatedAt.slice(0, 10);

const targets: [string, number, number][] = [
  ["Categories (with overview)", s.counts.categoriesWithContent, 40], ["Disciplines", s.counts.disciplines, 300], ["Concepts / subconcepts", s.counts.concepts, 1500],
  ["Method families", s.counts.methods, 40], ["Industries", s.counts.industries, 50], ["Software tools", s.counts.tools, 150],
  ["Applications", s.counts.applications, 300], ["Problems", s.counts.problems, 300], ["Projects", s.counts.projects, 100], ["Learning paths", s.counts.learningPaths, 20],
  ["Universal principles", s.counts.principles, 40],
];

const quality = [
  "# Content Quality Report", "", `_Generated ${kb.generatedAt} by \`npm run content:report\`. Do not edit by hand._`, "",
  "## Summary", "",
  "| Metric | Value |", "|---|---|",
  `| Canonical taxonomy disciplines with full records | ${q.taxonomy.authored} / ${q.taxonomy.canonical} (${pct(q.taxonomy.authored, q.taxonomy.canonical)}) |`,
  `| Distinct references | ${q.refs.total} |`, `| References with DOI | ${q.refs.withDoi} (${pct(q.refs.withDoi, q.refs.total)}) |`,
  `| Peer-reviewed references | ${q.refs.peerReviewed} |`, `| Crossref-matched (existence verified) | ${q.refs.verified} |`,
  `| Crossref not matched | ${q.refs.unverified} |`, `| Not yet checked | ${q.refs.notChecked} |`,
  `| Relationships (all explained) | ${kb.relationships.length} |`, `| Build issues (records skipped/warned) | ${q.buildIssues.length} |`, "",
  "## Verification status by collection", "", "| Collection | verified | partially_verified | pending_review | needs_correction | archived |", "|---|---|---|---|---|---|",
  ...Object.entries(q.status).map(([k, v]) => `| ${k} | ${v.verified ?? 0} | ${v.partially_verified ?? 0} | ${v.pending_review ?? 0} | ${v.needs_correction ?? 0} | ${v.archived ?? 0} |`), "",
  "Status meanings: **verified** means an expert reviewed the record. **partially_verified** means at least one cited reference was matched in Crossref. **pending_review** means no check has been done yet. No record is marked *verified* automatically.", "",
  "## Integrity", "", `- Broken concept references: ${q.brokenConceptRefs.length}`, `- Concepts with no parent discipline: ${q.orphanConcepts.length}`, `- Registry tools not linked from any record: ${q.unusedTools.length}`, `- Industries with fewer than 5 applications: ${q.industriesThin.length}${q.industriesThin.length ? ` (${q.industriesThin.join(", ")})` : ""}`, "",
  `## Discipline records below automated targets (${q.disciplineGaps.length})`, "",
  ...(q.disciplineGaps.length ? q.disciplineGaps.map((g) => `- **${g.name}** (\`${g.id}\`): ${g.gaps.join("; ")}`) : ["None."]), "",
  `## Build issues (${q.buildIssues.length})`, "", ...(q.buildIssues.length ? q.buildIssues.map((i) => `- ${i.level}: \`${i.file}\`${i.id ? ` [${i.id}]` : ""}: ${i.message}`) : ["None."]), "",
];
const progress = [
  "# Content Progress", "", `_Generated ${kb.generatedAt} by \`npm run content:report\`. Machine-readable state: \`content/progress.json\`._`, "",
  "## Against the minimum targets", "", "| Collection | Current | Minimum | Status |", "|---|---|---|---|",
  ...targets.map(([n, c, t]) => `| ${n} | ${c} | ${t} | ${c >= t ? "✅ met" : `⏳ ${t - c} to go`} |`), "",
  "## Per-category discipline coverage", "", "| # | Category | Authored / canonical | Overview |", "|---|---|---|---|",
  ...q.perCategory.map((c) => `| ${String(c.number).padStart(2, "0")} | ${c.name} | ${c.authored} / ${c.expected} | ${c.hasDefinition ? "✅" : "—"} |`), "",
  `## Next disciplines to write (${q.taxonomy.missingDisciplines.length} remaining)`, "",
  ...q.perCategory.filter((c) => c.missing.length).map((c) => `- **${String(c.number).padStart(2, "0")} ${c.name}:** ${c.missing.map((id) => id.replace("discipline-", "")).join(", ")}`), "",
  "## How to resume", "", "1. Pick the category with the lowest coverage above.", "2. Write records by following `docs/CONTENT_GUIDELINES.md`. Check each file with `npx tsx scripts/validate/check-files.ts <file>`.", "3. Run `npm run content:validate`, then `npm run content:report`.", "",
];
fs.mkdirSync(path.join(ROOT, "docs"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "docs", "CONTENT_QUALITY_REPORT.md"), quality.join("\n"));
fs.writeFileSync(path.join(ROOT, "docs", "CONTENT_PROGRESS.md"), progress.join("\n"));
fs.writeFileSync(path.join(ROOT, "content", "progress.json"), JSON.stringify({
  updated: today, counts: s.counts, targets: Object.fromEntries(targets.map(([n, c, t]) => [n, { current: c, minimum: t }])),
  categories: Object.fromEntries(q.perCategory.map((c) => [c.id, { authored: c.authored, expected: c.expected, overview: c.hasDefinition, missing: c.missing }])),
}, null, 2) + "\n");
console.log(`Wrote docs/CONTENT_QUALITY_REPORT.md, docs/CONTENT_PROGRESS.md and content/progress.json`);
console.log(targets.map(([n, c, t]) => `${c >= t ? "✓" : "·"} ${n}: ${c}/${t}`).join("\n"));

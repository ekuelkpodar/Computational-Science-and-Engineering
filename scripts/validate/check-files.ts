/**
 * Quick validator for content authors: `npx tsx scripts/validate/check-files.ts <file-or-dir> ...`
 * Checks schema, placeholder text, length targets and registry references.
 * Concept/principle references are checked against files that exist on disk.
 */
import fs from "node:fs";
import path from "node:path";
import { checkRecord, kindForFile, readRecords, listContentFiles, CONTENT, DIRS, type Issue } from "../../lib/validation/rules";

const args = process.argv.slice(2);
if (!args.length) { console.error("usage: check-files <file-or-dir>..."); process.exit(2); }
// Known ids for non-registry prefixes (concepts, principles, datasets, ...): read from disk.
const known = new Set<string>();
for (const dir of ["concepts", "principles", "datasets", "problems", "projects", "learning-paths"]) {
  for (const f of listContentFiles(dir)) { try { for (const r of readRecords(f)) known.add((r as { id: string }).id); } catch { /* ignore */ } }
}
const files: string[] = [];
for (const a of args) {
  const p = path.resolve(a);
  if (fs.statSync(p).isDirectory()) files.push(...listContentFiles(path.relative(CONTENT, p)));
  else files.push(p);
}
let errors = 0, warnings = 0;
const all: Issue[] = [];
for (const f of files) {
  const kind = kindForFile(f);
  if (!kind) { console.error(`skip (unknown content dir; expected one of ${Object.keys(DIRS).join(", ")}): ${f}`); continue; }
  let recs: unknown[];
  try { recs = readRecords(f); } catch (e) { all.push({ level: "error", file: f, message: `invalid JSON: ${(e as Error).message}` }); continue; }
  for (const r of recs) all.push(...checkRecord(kind, r, f, known));
}
for (const i of all) {
  if (i.level === "error") errors++; else warnings++;
  console.log(`${i.level.toUpperCase()} ${path.relative(CONTENT, i.file)}${i.id ? ` [${i.id}]` : ""}: ${i.message}`);
}
console.log(`\nChecked ${files.length} file(s): ${errors} error(s), ${warnings} warning(s).`);
process.exit(errors ? 1 : 0);

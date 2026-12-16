/** `npm run content:export` — write every export format to exports/ (and public/data/exports/ for static hosting). */
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "../../lib/validation/rules";
import type { KnowledgeBase } from "../../lib/content/types";
import { EXPORT_FORMATS, EXTENSIONS, serialize } from "../../lib/export/formats";

const kb: KnowledgeBase = JSON.parse(fs.readFileSync(path.join(ROOT, "generated", "kb.json"), "utf8"));
const outDirs = [path.join(ROOT, "exports"), path.join(ROOT, "public", "data", "exports")];
for (const d of outDirs) fs.mkdirSync(d, { recursive: true });
const write = (name: string, body: string) => { for (const d of outDirs) fs.writeFileSync(path.join(d, name), body); console.log(`  ${name} (${(Buffer.byteLength(body) / 1024).toFixed(0)} KB)`); };
for (const f of EXPORT_FORMATS) write(`cse-atlas.${EXTENSIONS[f]}`, serialize(kb, f));
for (const c of ["disciplines", "concepts", "methods", "industries", "problems", "tools", "projects", "relationships", "references"] as const) write(`${c}.csv`, serialize(kb, "csv", c));
console.log("Exports written to exports/ and public/data/exports/.");

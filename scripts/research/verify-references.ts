/**
 * `npm run references:verify` — existence check of cited works against Crossref metadata.
 *
 * For each distinct reference (deduplicated exactly as the build does):
 *   - with a DOI: GET https://api.crossref.org/works/{doi}; verified when the DOI resolves AND the title is similar.
 *   - without a DOI: bibliographic query (title + first author + year); verified only on a high-similarity
 *     title match with a compatible year. Books/courses/documentation absent from Crossref stay "unverified"
 *     with a note — that is NOT evidence the work is fake, just that this check could not confirm it.
 *
 * Results are written to content/references/verification.json (resumable: already-checked keys are skipped
 * unless --recheck). Options: --limit N, --recheck, --concurrency N (default 4), --dry-run.
 * Sends a generic User-Agent; no personal data is transmitted.
 */
import fs from "node:fs";
import path from "node:path";
import { CONTENT, DIRS, listContentFiles, readRecords } from "../../lib/validation/rules";
import { referenceKey } from "../../lib/content/reference-key";
import type { ReferenceInput } from "../../schemas";

type Result = { status: "verified" | "unverified" | "not_checked"; checkedAt?: string; matchedDoi?: string; matchedTitle?: string; score?: number; note?: string };
const argv = process.argv.slice(2);
const opt = (n: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : undefined; };
const LIMIT = Number(opt("--limit") ?? Infinity);
const CONC = Number(opt("--concurrency") ?? 4);
const RECHECK = argv.includes("--recheck");
const DRY = argv.includes("--dry-run");
const OUT = path.join(CONTENT, "references", "verification.json");
const UA = "CSE-Atlas-reference-check/1.0 (open educational project; https://github.com/)";

function collect(o: unknown, out: ReferenceInput[]) {
  if (Array.isArray(o)) o.forEach((x) => collect(x, out));
  else if (o && typeof o === "object") {
    for (const [k, v] of Object.entries(o)) {
      if (k === "references" && Array.isArray(v)) for (const r of v) if (r && typeof r === "object" && "title" in r) out.push(r as ReferenceInput);
      else collect(v, out);
    }
  }
}
const refs = new Map<string, ReferenceInput>();
for (const dir of Object.keys(DIRS)) for (const f of listContentFiles(dir)) { try { const out: ReferenceInput[] = []; collect(readRecords(f), out); for (const r of out) refs.set(referenceKey(r), r); } catch { /* invalid files are reported by content:validate */ } }

const existing: { results: Record<string, Result> } = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { results: {} };
const todo = [...refs].filter(([k]) => RECHECK || !existing.results[k] || existing.results[k].status === "not_checked").slice(0, LIMIT);
console.log(`${refs.size} distinct references; ${todo.length} to check.`);

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
function similarity(a: string, b: string) {
  const A = new Set(norm(a).split(" ").filter((w) => w.length > 2)), B = new Set(norm(b).split(" ").filter((w) => w.length > 2));
  if (!A.size || !B.size) return 0;
  let inter = 0; for (const w of A) if (B.has(w)) inter++;
  return inter / Math.min(A.size, B.size);
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getJson(url: string, tries = 3): Promise<{ status: number; body?: any }> /* Crossref JSON is untyped */ {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" } });
      if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 1500 * (i + 1))); continue; }
      return { status: r.status, body: r.ok ? await r.json() : undefined };
    } catch { await new Promise((res) => setTimeout(res, 1500 * (i + 1))); }
  }
  return { status: 0 };
}
async function check(r: ReferenceInput): Promise<Result> {
  const now = new Date().toISOString();
  if (r.doi) {
    const { status, body } = await getJson(`https://api.crossref.org/works/${encodeURIComponent(r.doi)}`);
    if (status === 200) {
      const t = (body?.message?.title?.[0] ?? "") as string;
      const sc = similarity(r.title, t + " " + (body?.message?.subtitle?.[0] ?? ""));
      return sc >= 0.6 ? { status: "verified", checkedAt: now, matchedDoi: r.doi, matchedTitle: t, score: +sc.toFixed(2) } : { status: "unverified", checkedAt: now, matchedDoi: r.doi, matchedTitle: t, score: +sc.toFixed(2), note: "DOI resolves but the registered title differs; check the citation." };
    }
    if (status === 404) return { status: "unverified", checkedAt: now, note: "DOI not found in Crossref (it may be registered with another agency such as DataCite)." };
    return { status: "not_checked", note: `Crossref request failed (${status}).` };
  }
  const q = new URLSearchParams({ "query.bibliographic": [r.title, r.authors[0] ?? "", r.year ?? ""].join(" "), rows: "5", select: "DOI,title,issued,author" });
  const { status, body } = await getJson(`https://api.crossref.org/works?${q}`);
  if (status !== 200) return { status: "not_checked", note: `Crossref request failed (${status}).` };
  let best: Result | null = null;
  for (const it of body?.message?.items ?? []) {
    const t = (it.title?.[0] ?? "") as string;
    const sc = similarity(r.title, t);
    const y = it.issued?.["date-parts"]?.[0]?.[0] as number | undefined;
    const yearOk = !r.year || !y || Math.abs(y - r.year) <= 2 || r.type === "book";
    if (sc >= 0.85 && yearOk && (!best || sc > (best.score ?? 0))) best = { status: "verified", checkedAt: now, matchedDoi: it.DOI, matchedTitle: t, score: +sc.toFixed(2) };
  }
  return best ?? { status: "unverified", checkedAt: now, note: r.type === "book" || r.type === "course" || r.type === "documentation" || r.type === "website" ? "No confident Crossref match; Crossref coverage of books, courses and documentation is incomplete." : "No confident Crossref match." };
}

let done = 0, verified = 0;
const queue = [...todo];
async function worker() {
  while (queue.length) {
    const [key, r] = queue.shift()!;
    const res = await check(r);
    existing.results[key] = res;
    if (res.status === "verified") verified++;
    if (++done % 25 === 0) { console.log(`  ${done}/${todo.length} checked (${verified} verified)`); if (!DRY) save(); }
  }
}
function save() { fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify({ source: "Crossref REST API (api.crossref.org)", method: "scripts/research/verify-references.ts", updated: new Date().toISOString(), results: Object.fromEntries(Object.entries(existing.results).sort()) }, null, 1) + "\n"); }
async function main() {
  await Promise.all(Array.from({ length: CONC }, worker));
  if (!DRY) save();
  const all = Object.values(existing.results);
  console.log(`Done: ${done} checked now (${verified} verified). Totals: ${all.filter((r) => r.status === "verified").length} verified, ${all.filter((r) => r.status === "unverified").length} unverified, ${all.filter((r) => r.status === "not_checked").length} not checked.`);
}
main();

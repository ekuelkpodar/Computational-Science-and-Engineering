import MiniSearch, { type SearchResult } from "minisearch";
import type { SearchDoc } from "./documents";
import { expandQuery, STOPWORDS } from "./synonyms";

/** Build a MiniSearch index over the compact search documents (fuzzy, prefix, synonym-aware). */
export function createIndex(docs: SearchDoc[]) {
  const ms = new MiniSearch<SearchDoc>({
    fields: ["n", "a", "k", "s", "x"],
    storeFields: ["id", "t", "n", "s", "u", "f", "a"],
    processTerm: (term) => {
      const t = term.toLowerCase();
      return STOPWORDS.has(t) ? null : t;
    },
    searchOptions: { boost: { n: 5, a: 4, k: 2, s: 1.2, x: 0.6 }, prefix: (t) => t.length > 2, fuzzy: (t) => (t.length > 4 ? 0.2 : t.length > 3 ? 0.1 : false), combineWith: "OR" },
  });
  ms.addAll(docs);
  return ms;
}
export type Hit = { id: string; t: string; n: string; s: string; u: string; f: SearchDoc["f"]; score: number; terms: string[] };

export function runSearch(ms: MiniSearch<SearchDoc>, q: string, opts: { types?: string[]; limit?: number; facets?: Partial<Record<keyof SearchDoc["f"], string>> } = {}): Hit[] {
  const { terms, expansions } = expandQuery(q);
  if (!terms.length && !q.trim()) return [];
  const main = ms.search(q, {});
  const scores = new Map<string, SearchResult>();
  for (const r of main) scores.set(r.id as string, r);
  if (expansions.length) {
    for (const r of ms.search(expansions.join(" "), {})) {
      const prev = scores.get(r.id as string);
      if (prev) prev.score += r.score * 0.35;
      else scores.set(r.id as string, { ...r, score: r.score * 0.35 });
    }
  }
  let hits = [...scores.values()].map((r) => ({ id: r.id as string, t: r.t, n: r.n, s: r.s, u: r.u, f: r.f, a: r.a, score: r.score, terms: r.terms })) as Hit[];
  // Exact name / acronym matches first.
  const ql = q.trim().toLowerCase();
  for (const h of hits) {
    const aliases = ((h as Hit & { a?: string }).a ?? "").toLowerCase().split("|").map((x) => x.trim());
    if (h.n.toLowerCase() === ql || (ql.length > 1 && aliases.includes(ql))) h.score *= 3;
  }
  if (opts.types?.length) hits = hits.filter((h) => opts.types!.includes(h.t));
  if (opts.facets) {
    for (const [k, v] of Object.entries(opts.facets)) {
      if (!v) continue;
      hits = hits.filter((h) => {
        const fv = h.f?.[k as keyof SearchDoc["f"]];
        return Array.isArray(fv) ? fv.includes(v) : fv === v;
      });
    }
  }
  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, opts.limit ?? 50);
}

/** Split text into highlighted / plain segments for the matched terms (safe for React rendering). */
export function highlight(text: string, terms: string[]): { text: string; hit: boolean }[] {
  const ts = [...new Set(terms.filter((t) => t.length > 1).map((t) => t.toLowerCase()))];
  if (!ts.length) return [{ text, hit: false }];
  const re = new RegExp(`(${ts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
  return text.split(re).filter(Boolean).map((part) => ({ text: part, hit: ts.includes(part.toLowerCase()) }));
}

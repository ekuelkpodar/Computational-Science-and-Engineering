import { expandQuery } from "../search/synonyms";

/**
 * Deterministic problem-first matcher (no external AI). Scores problems against a free-text
 * description using structured fields, synonyms, keywords and relevance weights, and explains
 * every recommendation.
 */
export type MatchableProblem = { id: string; slug: string; title: string; theme: string; synonyms: string[]; keywords: string[]; description: string; approaches: string[]; algorithms: string[]; disciplineIds: string[]; methodIds: string[] };
export type MatchReason = { field: string; term: string; via?: string; weight: number };
export type ProblemMatch = { problem: MatchableProblem; score: number; reasons: MatchReason[] };

export function stem(w: string): string {
  if (w.length <= 3) return w;
  if (w.endsWith("ies") && w.length > 4) return `${w.slice(0, -3)}y`;
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ed") && w.length > 4) return w.slice(0, -2);
  if (w.endsWith("es") && /(ss|x|ch|sh)es$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(stem);

const FIELDS: { key: keyof MatchableProblem; label: string; weight: number }[] = [
  { key: "title", label: "problem title", weight: 6 },
  { key: "synonyms", label: "how people phrase it", weight: 4 },
  { key: "keywords", label: "keywords", weight: 3 },
  { key: "approaches", label: "recommended approaches", weight: 1.2 },
  { key: "algorithms", label: "algorithms", weight: 1.2 },
  { key: "description", label: "description", weight: 1 },
];

export function matchProblems(query: string, problems: MatchableProblem[], limit = 12): ProblemMatch[] {
  const { terms, expansions } = expandQuery(query);
  const qTerms = [...new Set(terms.map(stem))];
  const qExp = [...new Set(expansions.flatMap((e) => words(e)))].filter((e) => !qTerms.includes(e));
  const expSource = new Map<string, string>();
  for (const t of terms) for (const e of expandQuery(t).expansions) for (const w of words(e)) if (!expSource.has(w)) expSource.set(w, t);
  if (!qTerms.length) return [];
  const qNorm = words(query).join(" ");
  const out: ProblemMatch[] = [];
  for (const p of problems) {
    const reasons: MatchReason[] = [];
    let score = 0;
    let matchedQueryTerms = 0;
    for (const f of FIELDS) {
      const v = p[f.key];
      const texts = Array.isArray(v) ? (v as string[]) : [v as string];
      const bag = new Set(texts.flatMap(words));
      for (const t of qTerms) if (bag.has(t)) { score += f.weight; reasons.push({ field: f.label, term: t, weight: f.weight }); }
      for (const e of qExp) if (bag.has(e)) { score += f.weight * 0.4; reasons.push({ field: f.label, term: e, via: expSource.get(e), weight: f.weight * 0.4 }); }
      if (f.key === "synonyms" || f.key === "title") {
        for (const t of texts) {
          const tn = words(t).join(" ");
          if (qNorm.length > 6 && (tn.includes(qNorm) || qNorm.includes(tn))) { score += 12; reasons.push({ field: f.label, term: t, weight: 12 }); }
        }
      }
    }
    const titleBag = new Set([...words(p.title), ...p.synonyms.flatMap(words), ...p.keywords.flatMap(words)]);
    matchedQueryTerms = qTerms.filter((t) => titleBag.has(t)).length;
    // Coverage bonus: reward problems that match many of the user's terms.
    score *= 1 + matchedQueryTerms / qTerms.length;
    if (score > 0) out.push({ problem: p, score, reasons });
  }
  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

/** Human-readable explanation for a match. */
export function explainMatch(m: ProblemMatch): string {
  const best = new Map<string, MatchReason>();
  for (const r of m.reasons) { const k = `${r.term}`; if (!best.has(k) || best.get(k)!.weight < r.weight) best.set(k, r); }
  const parts = [...best.values()].sort((a, b) => b.weight - a.weight).slice(0, 4).map((r) => (r.via ? `“${r.via}” → related term “${r.term}” in ${r.field}` : `“${r.term}” in ${r.field}`));
  return `Matched ${parts.join("; ")}.`;
}

/** Aggregate disciplines and methods across the top matches, with reasons. */
export function aggregateRecommendations(matches: ProblemMatch[]) {
  const disc = new Map<string, { score: number; via: string[] }>();
  const meth = new Map<string, { score: number; via: string[] }>();
  matches.slice(0, 6).forEach((m, rank) => {
    const w = m.score / (rank + 1);
    for (const d of m.problem.disciplineIds) { const e = disc.get(d) ?? { score: 0, via: [] }; e.score += w; e.via.push(m.problem.title); disc.set(d, e); }
    for (const d of m.problem.methodIds) { const e = meth.get(d) ?? { score: 0, via: [] }; e.score += w; e.via.push(m.problem.title); meth.set(d, e); }
  });
  const sort = (x: Map<string, { score: number; via: string[] }>) => [...x.entries()].sort((a, b) => b[1].score - a[1].score).slice(0, 8).map(([id, v]) => ({ id, via: [...new Set(v.via)] }));
  return { disciplines: sort(disc), methods: sort(meth) };
}

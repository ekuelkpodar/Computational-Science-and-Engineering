import type { KnowledgeBase } from "./types";

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

/** Content-quality and completeness metrics shared by the /quality dashboard and `npm run content:report`. */
export function computeQuality(kb: KnowledgeBase) {
  const taxonomy = new Map<string, string>(); // canonical discipline id -> category id
  for (const m of kb.importMapping) if (m.resolution === "canonical") taxonomy.set(m.targetId, m.sourceCategory);
  const authored = new Set(kb.disciplines.map((d) => d.id));
  const perCategory = kb.categories.map((c) => {
    const expected = [...taxonomy].filter(([, cat]) => cat === c.id).map(([id]) => id);
    const done = expected.filter((id) => authored.has(id));
    return { id: c.id, number: c.number, name: c.name, slug: c.slug, hasDefinition: !!c.definition, expected: expected.length, authored: done.length, missing: expected.filter((id) => !authored.has(id)) };
  });
  const missingDisciplines = [...taxonomy.keys()].filter((id) => !authored.has(id));

  const disciplineGaps = kb.disciplines.map((d) => {
    const gaps: string[] = [];
    const sw = words(d.summary), bw = words(d.beginnerExplanation), tw = words(d.technicalExplanation);
    if (sw < 15 || sw > 30) gaps.push(`summary ${sw} words (target 15–30)`);
    if (bw < 50 || bw > 100) gaps.push(`beginner ${bw} words (target 50–100)`);
    if (tw < 100 || tw > 200) gaps.push(`technical ${tw} words (target 100–200)`);
    if (d.conceptIds.length < 5) gaps.push(`${d.conceptIds.length} concepts (<5)`);
    if (d.industries.length < 3) gaps.push(`${d.industries.length} industries (<3)`);
    if (!d.equations.length) gaps.push("no equations");
    if (d.references.length < 2) gaps.push(`${d.references.length} reference(s)`);
    if (!d.references.some((r) => r.doi)) gaps.push("no DOI reference");
    return { id: d.id, name: d.name, slug: d.slug, gaps };
  }).filter((x) => x.gaps.length);

  const conceptIds = new Set(kb.concepts.map((c) => c.id));
  const brokenConceptRefs = kb.disciplines.flatMap((d) => d.conceptIds.filter((c) => !conceptIds.has(c)).map((c) => ({ from: d.id, missing: c })));
  const orphanConcepts = kb.concepts.filter((c) => !c.parentDisciplineIds.length).map((c) => c.id);
  const usedTools = new Set([...kb.disciplines.flatMap((d) => d.toolIds), ...kb.methods.flatMap((m) => m.toolIds ?? []), ...kb.projects.flatMap((p) => p.toolIds)]);
  const unusedTools = kb.tools.filter((t) => !usedTools.has(t.id)).map((t) => t.id);
  const industriesThin = kb.industries.filter((i) => i.applicationIds.length < 5).map((i) => i.id);

  const status: Record<string, Record<string, number>> = {};
  const add = (k: string, s: string) => { status[k] ??= {}; status[k][s] = (status[k][s] ?? 0) + 1; };
  for (const [k, list] of Object.entries({ categories: kb.categories.filter((c) => c.definition), disciplines: kb.disciplines, concepts: kb.concepts, methods: kb.methods, industries: kb.industries, problems: kb.problems, tools: kb.tools, projects: kb.projects, paths: kb.paths, principles: kb.principles }))
    for (const r of list as { verificationStatus?: string }[]) add(k, r.verificationStatus ?? "pending_review");
  const refs = { total: kb.references.length, withDoi: kb.references.filter((r) => r.doi).length, peerReviewed: kb.references.filter((r) => r.peerReviewed).length, verified: kb.references.filter((r) => r.verification.status === "verified").length, unverified: kb.references.filter((r) => r.verification.status === "unverified").length, notChecked: kb.references.filter((r) => r.verification.status === "not_checked").length };
  const uncitedDisciplines = kb.disciplines.filter((d) => !d.references.length).length;

  return {
    generatedAt: kb.generatedAt,
    taxonomy: { canonical: taxonomy.size, authored: [...taxonomy.keys()].filter((id) => authored.has(id)).length, coverage: taxonomy.size ? authored.size / taxonomy.size : 0, missingDisciplines },
    perCategory,
    disciplineGaps,
    brokenConceptRefs,
    orphanConcepts,
    unusedTools,
    industriesThin,
    status,
    refs,
    uncitedDisciplines,
    buildIssues: kb.buildIssues,
  };
}
export type QualityReport = ReturnType<typeof computeQuality>;

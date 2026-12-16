import type { KnowledgeBase } from "./types";

/** Live statistics derived from the compiled knowledge base — never hard-coded. */
export function computeStatistics(kb: KnowledgeBase) {
  const all = [...kb.categories, ...kb.disciplines, ...kb.concepts, ...kb.methods] as { verificationStatus: string }[];
  const byStatus: Record<string, number> = {};
  for (const r of all) byStatus[r.verificationStatus] = (byStatus[r.verificationStatus] ?? 0) + 1;
  const refByStatus: Record<string, number> = {};
  for (const r of kb.references) refByStatus[r.verification.status] = (refByStatus[r.verification.status] ?? 0) + 1;
  return {
    generatedAt: kb.generatedAt,
    counts: {
      groups: kb.groups.length,
      categories: kb.categories.length,
      categoriesWithContent: kb.categories.filter((c) => c.definition).length,
      disciplines: kb.disciplines.length,
      concepts: kb.concepts.length,
      methods: kb.methods.length,
      algorithms: kb.algorithms.length,
      mathematics: kb.math.length,
      industries: kb.industries.length,
      applications: kb.applications.length,
      problems: kb.problems.length,
      tools: kb.tools.length,
      pythonPackages: kb.tools.filter((t) => t.kind === "python-package").length,
      datasets: kb.datasets.length,
      projects: kb.projects.length,
      learningPaths: kb.paths.length,
      principles: kb.principles.length,
      engines: kb.engines.length,
      references: kb.references.length,
      relationships: kb.relationships.length,
    },
    verification: { records: byStatus, references: refByStatus },
  };
}
export type Statistics = ReturnType<typeof computeStatistics>;

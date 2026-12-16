/** Canonical URL for any knowledge-base entity id. */
export function entityType(id: string): string {
  return id.split("-")[0];
}
export function hrefFor(id: string, ctx?: { methodSlug?: string; industrySlug?: string }): string {
  const [prefix, ...rest] = id.split("-");
  const slug = rest.join("-");
  switch (prefix) {
    case "group": return `/atlas#${id}`;
    case "category": return `/categories/${slug}`;
    case "discipline": return `/disciplines/${slug}`;
    case "concept": return `/concepts/${slug}`;
    case "math": return `/mathematics/${slug}`;
    case "method": return `/methods/${slug}`;
    case "algorithm": return ctx?.methodSlug ? `/methods/${ctx.methodSlug}#${id}` : `/methods#${id}`;
    case "industry": return `/industries/${slug}`;
    case "application": return ctx?.industrySlug ? `/industries/${ctx.industrySlug}#${id}` : `/industries#${id}`;
    case "problem": return `/problems/${slug}`;
    case "tool": return `/tools/${slug}`;
    case "dataset": return `/resources#${id}`;
    case "project": return `/projects/${slug}`;
    case "path": return `/learning/${slug}`;
    case "principle": return `/connections/${slug}`;
    case "engine": return `/engines#${id}`;
    case "ref": return `/resources#${id}`;
    default: return "/";
  }
}
export const TYPE_LABELS: Record<string, string> = {
  group: "Scientific group", category: "Category", discipline: "Discipline", concept: "Concept", math: "Mathematics",
  method: "Method", algorithm: "Algorithm", industry: "Industry", application: "Application", problem: "Problem",
  tool: "Software", dataset: "Dataset", project: "Project", path: "Learning path", principle: "Universal principle",
  engine: "Computational engine", ref: "Reference",
};

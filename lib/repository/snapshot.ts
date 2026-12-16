import type { KnowledgeBase } from "../content/types";
import type { AtlasRepository, Collection } from "./types";

const COLLECTIONS: Collection[] = ["groups", "categories", "disciplines", "concepts", "math", "methods", "algorithms", "engines", "industries", "applications", "problems", "tools", "datasets", "projects", "paths", "principles", "references"];

/** Materialize a full KnowledgeBase through the repository (works in static and PostgreSQL modes). Used by exports and the quality dashboard. */
export async function snapshot(repo: AtlasRepository): Promise<KnowledgeBase> {
  const [stats, importMapping, buildIssues, ...lists] = await Promise.all([repo.statistics(), repo.importMapping(), repo.buildIssues(), ...COLLECTIONS.map((c) => repo.all(c))]);
  const kb = { version: "1", generatedAt: stats.generatedAt, importMapping, buildIssues, aliases: {} } as unknown as KnowledgeBase;
  COLLECTIONS.forEach((c, i) => ((kb as Record<string, unknown>)[c] = lists[i]));
  kb.relationships = await repo.relationships({});
  return kb;
}

import type { EntityType, KnowledgeBase, RelationshipRec } from "../content/types";
import type { Statistics } from "../content/statistics";

export type EntityRef = { id: string; type: string; name: string; href: string; summary?: string };
export type ListOptions = { page?: number; pageSize?: number; sort?: string; filter?: Record<string, string | undefined>; q?: string };
export type Page<T> = { items: T[]; total: number; page: number; pageSize: number };
export type RelationshipFilter = { sourceId?: string; targetId?: string; anyId?: string; type?: string; limit?: number };

/** Collections exposed by the repository, keyed by their KnowledgeBase property name. */
export type Collection = Exclude<keyof KnowledgeBase, "version" | "generatedAt" | "importMapping" | "aliases" | "buildIssues">;
export const COLLECTION_OF: Record<EntityType, Collection> = {
  group: "groups", category: "categories", discipline: "disciplines", concept: "concepts", math: "math", method: "methods",
  algorithm: "algorithms", industry: "industries", application: "applications", problem: "problems", tool: "tools",
  dataset: "datasets", project: "projects", path: "paths", principle: "principles", engine: "engines", reference: "references",
};

/**
 * Data access abstraction shared by MODE 1 (static generated JSON) and MODE 2 (PostgreSQL).
 * Pages and API routes depend only on this interface.
 */
export interface AtlasRepository {
  mode: "static" | "postgres";
  statistics(): Promise<Statistics>;
  all<C extends Collection>(collection: C): Promise<KnowledgeBase[C]>;
  bySlug<C extends Collection>(collection: C, slug: string): Promise<KnowledgeBase[C][number] | null>;
  byId(id: string): Promise<{ id: string } | null>;
  refs(ids: string[]): Promise<EntityRef[]>;
  relationships(filter: RelationshipFilter): Promise<RelationshipRec[]>;
  resolveAlias(type: string, slug: string): Promise<string | null>;
  importMapping(): Promise<KnowledgeBase["importMapping"]>;
  buildIssues(): Promise<KnowledgeBase["buildIssues"]>;
}

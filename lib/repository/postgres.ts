import { Pool } from "pg";
import type { KnowledgeBase, RelationshipRec } from "../content/types";
import { hrefFor } from "../content/links";
import type { Statistics } from "../content/statistics";
import { summaryOf } from "./static";
import type { AtlasRepository, Collection, EntityRef, RelationshipFilter } from "./types";

/**
 * MODE 2 — PostgreSQL-backed repository. Entities are stored as JSONB documents in a single
 * `entities` table (see database/migrations), indexed by collection, slug and JSONB GIN, and
 * typed edges in `relationships`. The domain model is identical to the static mode.
 */
let pool: Pool | null = null;
const db = () => (pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 5 }));

export function createPostgresRepository(): AtlasRepository {
  const meta = async <T>(key: string): Promise<T> => (await db().query("select value from kb_meta where key = $1", [key])).rows[0]?.value as T;
  return {
    mode: "postgres",
    async statistics() { return meta<Statistics>("statistics"); },
    async all<C extends Collection>(c: C) {
      const { rows } = await db().query("select data from entities where collection = $1 order by sort_key", [c]);
      return rows.map((r) => r.data) as KnowledgeBase[C];
    },
    async bySlug<C extends Collection>(c: C, slug: string) {
      const { rows } = await db().query("select data from entities where collection = $1 and slug = $2 limit 1", [c, slug]);
      return (rows[0]?.data ?? null) as KnowledgeBase[C][number] | null;
    },
    async byId(id: string) {
      const { rows } = await db().query("select data from entities where id = $1", [id]);
      return rows[0]?.data ?? null;
    },
    async refs(ids: string[]) {
      if (!ids.length) return [];
      const { rows } = await db().query("select id, data from entities where id = any($1)", [ids]);
      const byId = new Map(rows.map((r) => [r.id as string, r.data as Record<string, unknown>]));
      const out: EntityRef[] = [];
      for (const id of [...new Set(ids)]) {
        const r = byId.get(id);
        if (!r) continue;
        out.push({ id, type: id.split("-")[0], name: (r.name ?? r.title ?? id) as string, href: hrefFor(id), summary: summaryOf(r) });
      }
      return out;
    },
    async relationships(f: RelationshipFilter) {
      const where: string[] = [];
      const args: unknown[] = [];
      if (f.sourceId) { args.push(f.sourceId); where.push(`source_id = $${args.length}`); }
      if (f.targetId) { args.push(f.targetId); where.push(`target_id = $${args.length}`); }
      if (f.anyId) { args.push(f.anyId); where.push(`(source_id = $${args.length} or target_id = $${args.length})`); }
      if (f.type) { args.push(f.type); where.push(`relationship_type = $${args.length}`); }
      const sql = `select data from relationships ${where.length ? `where ${where.join(" and ")}` : ""} ${f.limit ? `limit ${Number(f.limit)}` : ""}`;
      return (await db().query(sql, args)).rows.map((r) => r.data as RelationshipRec);
    },
    async resolveAlias(type: string, slug: string) {
      const aliases = await meta<Record<string, string>>("aliases");
      return aliases?.[`${type}:${slug}`] ?? null;
    },
    async importMapping() { return meta<KnowledgeBase["importMapping"]>("importMapping"); },
    async buildIssues() { return meta<KnowledgeBase["buildIssues"]>("buildIssues"); },
  };
}

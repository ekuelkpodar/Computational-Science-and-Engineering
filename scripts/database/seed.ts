/**
 * `npm run db:seed` — load generated/kb.json (run `npm run content:build` first) into PostgreSQL.
 * Replaces all rows in one transaction, so the database always mirrors exactly one content build.
 */
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { ROOT } from "../../lib/validation/rules";
import type { KnowledgeBase } from "../../lib/content/types";
import { computeStatistics } from "../../lib/content/statistics";

const COLLECTIONS = ["groups", "categories", "disciplines", "concepts", "math", "methods", "algorithms", "engines", "industries", "applications", "problems", "tools", "datasets", "projects", "paths", "principles", "references"] as const;

async function main() {
  if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set (see .env.example)."); process.exit(1); }
  const kbFile = path.join(ROOT, "generated", "kb.json");
  if (!fs.existsSync(kbFile)) { console.error("generated/kb.json not found — run `npm run content:build` first."); process.exit(1); }
  const kb: KnowledgeBase = JSON.parse(fs.readFileSync(kbFile, "utf8"));
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("begin");
  try {
    await client.query("truncate relationships, entities, kb_meta");
    for (const c of COLLECTIONS) {
      const rows = kb[c] as unknown as Record<string, unknown>[];
      for (let i = 0; i < rows.length; i += 500) {
        const chunk = rows.slice(i, i + 500);
        const vals: unknown[] = [];
        const ph = chunk.map((r, j) => {
          const name = String(r.name ?? r.title ?? r.id);
          vals.push(c, r.id, r.slug ?? null, name.toLowerCase(), name, r.verificationStatus ?? null, JSON.stringify(r));
          const b = j * 7;
          return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7}::jsonb)`;
        });
        await client.query(`insert into entities (collection,id,slug,sort_key,name,verification_status,data) values ${ph.join(",")}`, vals);
      }
      console.log(`  ${c}: ${rows.length}`);
    }
    for (let i = 0; i < kb.relationships.length; i += 1000) {
      const chunk = kb.relationships.slice(i, i + 1000);
      const vals: unknown[] = [];
      const ph = chunk.map((r, j) => {
        vals.push(r.id, r.sourceId, r.targetId, r.relationshipType, r.explanation, r.verificationStatus, r.derived, JSON.stringify(r));
        const b = j * 8;
        return `($${b + 1},$${b + 2},$${b + 3},$${b + 4},$${b + 5},$${b + 6},$${b + 7},$${b + 8}::jsonb)`;
      });
      await client.query(`insert into relationships (id,source_id,target_id,relationship_type,explanation,verification_status,derived,data) values ${ph.join(",")} on conflict (id) do nothing`, vals);
    }
    console.log(`  relationships: ${kb.relationships.length}`);
    const meta: Record<string, unknown> = { statistics: computeStatistics(kb), importMapping: kb.importMapping, aliases: kb.aliases, buildIssues: kb.buildIssues, version: kb.version, generatedAt: kb.generatedAt };
    for (const [k, v] of Object.entries(meta)) await client.query("insert into kb_meta (key, value) values ($1, $2::jsonb)", [k, JSON.stringify(v)]);
    await client.query("commit");
    console.log("Seed complete.");
  } catch (e) { await client.query("rollback"); throw e; } finally { await client.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });

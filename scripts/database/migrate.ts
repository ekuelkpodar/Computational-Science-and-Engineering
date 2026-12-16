/** `npm run db:migrate` — apply database/migrations/*.sql in order (idempotent). Requires DATABASE_URL. */
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { ROOT } from "../../lib/validation/rules";

async function main() {
  if (!process.env.DATABASE_URL) { console.error("DATABASE_URL is not set (see .env.example)."); process.exit(1); }
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  await client.query("create table if not exists schema_migrations (version text primary key, applied_at timestamptz not null default now())");
  const dir = path.join(ROOT, "database", "migrations");
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    const { rowCount } = await client.query("select 1 from schema_migrations where version = $1", [f]);
    if (rowCount) { console.log(`= ${f} (already applied)`); continue; }
    await client.query("begin");
    try {
      await client.query(fs.readFileSync(path.join(dir, f), "utf8"));
      await client.query("insert into schema_migrations (version) values ($1)", [f]);
      await client.query("commit");
      console.log(`+ ${f}`);
    } catch (e) { await client.query("rollback"); throw e; }
  }
  await client.end();
}
main().catch((e) => { console.error(e); process.exit(1); });

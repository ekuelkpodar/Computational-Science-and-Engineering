/**
 * Parse content/taxonomy/source-taxonomy.md (the taxonomy supplied in the
 * project brief), assign stable IDs, merge duplicates, apply documented
 * aliases/reclassifications and write content/taxonomy/taxonomy.json.
 *
 * The output retains an import mapping for EVERY source item so that each
 * supplied taxonomy entry is accounted for (canonical record, merged
 * duplicate, alias or reclassification).
 */
import fs from "node:fs";
import path from "node:path";
import { slugify } from "../../lib/taxonomy/slug";

const root = path.resolve(__dirname, "../..");
const src = fs.readFileSync(path.join(root, "content/taxonomy/source-taxonomy.md"), "utf8");
const rules = JSON.parse(fs.readFileSync(path.join(root, "content/taxonomy/reclassification.json"), "utf8"));

type Item = { category: string; name: string; order: number };
const groups: { id: string; name: string; categoryNumbers: string[] }[] = [];
const categories: { number: string; name: string; groupId: string }[] = [];
const items: Item[] = [];
let order = 0;
for (const raw of src.split("\n")) {
  const line = raw.trim();
  if (line.startsWith("# GROUP ")) {
    const [id, name] = line.slice(8).split("|").map((s) => s.trim());
    groups.push({ id, name, categoryNumbers: [] });
  } else if (line.startsWith("## ")) {
    const [num, name] = line.slice(3).split("|").map((s) => s.trim());
    categories.push({ number: num, name, groupId: groups[groups.length - 1].id });
    groups[groups.length - 1].categoryNumbers.push(num);
  } else if (line.startsWith("- ")) {
    items.push({ category: categories[categories.length - 1].number, name: line.slice(2).trim(), order: order++ });
  }
}

const norm = (s: string) => slugify(s);
const aliasMap = new Map<string, { target: string; reason: string }>(
  rules.aliases.map((a: { source: string; target: string; reason: string }) => [norm(a.source), { target: a.target, reason: a.reason }]),
);
const reclass = new Map<string, { kind: string; targetId: string; reason: string }>(
  rules.reclassifications.map((r: { source: string; kind: string; targetId: string; reason: string }) => [norm(r.source), r]),
);
const primaryOverride = new Map<string, string>(
  rules.primaryCategoryOverrides.map((o: { name: string; primaryCategory: string }) => [norm(o.name), o.primaryCategory]),
);

type Disc = { id: string; slug: string; name: string; primaryCategoryId: string; categoryIds: string[]; aliases: string[] };
const disciplines = new Map<string, Disc>();
const mapping: Record<string, unknown>[] = [];
const catId = (n: string) => `category-${n}`;

// First pass: canonical disciplines (non-alias, non-reclassified), merging exact duplicates.
for (const it of items) {
  const key = norm(it.name);
  if (aliasMap.has(key) || reclass.has(key)) continue;
  const existing = disciplines.get(key);
  if (existing) {
    if (!existing.categoryIds.includes(catId(it.category))) existing.categoryIds.push(catId(it.category));
  } else {
    disciplines.set(key, { id: `discipline-${key}`, slug: key, name: it.name, primaryCategoryId: catId(it.category), categoryIds: [catId(it.category)], aliases: [] });
  }
}
for (const [key, d] of disciplines) {
  const o = primaryOverride.get(key);
  if (o) d.primaryCategoryId = catId(o);
}
// Second pass: aliases attach their category to the target.
for (const it of items) {
  const key = norm(it.name);
  const a = aliasMap.get(key);
  if (!a) continue;
  const target = disciplines.get(norm(a.target));
  if (!target) throw new Error(`Alias target not found: ${a.target}`);
  if (!target.categoryIds.includes(catId(it.category))) target.categoryIds.push(catId(it.category));
  if (!target.aliases.includes(it.name) && it.name !== target.name) target.aliases.push(it.name);
}
// Import mapping for every source item.
const seen = new Map<string, number>();
for (const it of items) {
  const key = norm(it.name);
  const count = (seen.get(key) ?? 0) + 1;
  seen.set(key, count);
  const base = { sourceCategory: catId(it.category), sourceName: it.name };
  if (aliasMap.has(key)) {
    const a = aliasMap.get(key)!;
    mapping.push({ ...base, resolution: "alias", targetId: disciplines.get(norm(a.target))!.id, reason: a.reason });
  } else if (reclass.has(key)) {
    const r = reclass.get(key)!;
    mapping.push({ ...base, resolution: `reclassified-${r.kind}`, targetId: r.targetId, reason: r.reason });
  } else if (count > 1) {
    mapping.push({ ...base, resolution: "merged-duplicate", targetId: disciplines.get(key)!.id, reason: "Listed in more than one category; one canonical record belongs to all listed categories." });
  } else {
    mapping.push({ ...base, resolution: "canonical", targetId: disciplines.get(key)!.id });
  }
}

const out = {
  generatedFrom: "content/taxonomy/source-taxonomy.md",
  counts: { groups: groups.length, categories: categories.length, sourceItems: items.length, canonicalDisciplines: disciplines.size },
  groups: groups.map((g) => ({ id: `group-${g.id}`, key: g.id, name: g.name, categoryIds: g.categoryNumbers.map(catId) })),
  categories: categories.map((c) => ({ id: catId(c.number), number: Number(c.number), name: c.name, slug: slugify(c.name), groupId: `group-${c.groupId}` })),
  disciplines: [...disciplines.values()],
  importMapping: mapping,
};
fs.writeFileSync(path.join(root, "content/taxonomy/taxonomy.json"), JSON.stringify(out, null, 2) + "\n");
console.log(out.counts);

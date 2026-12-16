/**
 * Compile the version-controlled content files into the normalized knowledge base.
 *
 *   content/**.json  ──►  generated/kb.json            (full knowledge base used by the server / API)
 *                    ──►  public/data/search-docs.json (compact documents for client-side MiniSearch)
 *                    ──►  public/data/graph.json       (compact node/edge list for the graph explorer)
 *                    ──►  public/data/kb-stats.json    (live statistics)
 *
 * Invalid records are skipped and reported (see `npm run content:validate` for the strict check),
 * so the application stays usable while content is being written.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { CONTENT, ROOT, SCHEMAS, listContentFiles, readRecords, type Kind } from "../../lib/validation/rules";
import type * as S from "../../schemas";
import type {
  KnowledgeBase, ReferenceRecord, RelationshipRec, CategoryRec, DisciplineRec, MethodRec, IndustryRec, ApplicationRec, MathRec, EngineRec, GroupRec, ConceptRec, PathRec, AlgorithmRec,
} from "../../lib/content/types";
import { buildSearchDocs } from "../../lib/search/documents";
import { buildCompactGraph } from "../../lib/graph/compact";
import { computeStatistics } from "../../lib/content/statistics";
import { slugify } from "../../lib/taxonomy/slug";
import { referenceKey } from "../../lib/content/reference-key";

const issues: KnowledgeBase["buildIssues"] = [];
function load<T>(dir: string, kind: Kind): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  for (const file of listContentFiles(dir)) {
    let recs: unknown[];
    try { recs = readRecords(file); } catch (e) { issues.push({ level: "error", file, message: `invalid JSON: ${(e as Error).message}` }); continue; }
    for (const r of recs) {
      const res = SCHEMAS[kind].safeParse(r);
      const id = (r as { id?: string })?.id;
      if (!res.success) {
        issues.push({ level: "error", file: path.relative(ROOT, file), id, message: `skipped: ${res.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}` });
        continue;
      }
      const rec = res.data as { id: string };
      if (seen.has(rec.id)) { issues.push({ level: "error", file: path.relative(ROOT, file), id, message: "duplicate id skipped" }); continue; }
      seen.add(rec.id);
      out.push(res.data as T);
    }
  }
  return out;
}

const taxonomy = JSON.parse(fs.readFileSync(path.join(CONTENT, "taxonomy/taxonomy.json"), "utf8"));
const groupsRaw = load<S.Group>("scientific-groups", "group");
const categoriesRaw = load<S.Category>("categories", "category");
const disciplinesRaw = load<S.Discipline>("disciplines", "discipline");
const conceptsRaw = load<S.Concept>("concepts", "concept");
const mathRaw = load<S.MathFoundation>("mathematics", "math");
const methodsRaw = load<S.Method>("methods", "method");
const enginesRaw = load<S.Engine>("engines", "engine");
const industriesRaw = load<S.Industry>("industries", "industry");
const problems = load<S.Problem>("problems", "problem");
const tools = load<S.Tool>("tools", "tool");
const datasets = load<S.Dataset>("datasets", "dataset");
const projects = load<S.Project>("projects", "project");
const pathsRaw = load<S.LearningPath>("learning-paths", "path");
const principles = load<S.Principle>("principles", "principle");
const extraRelationships = load<S.Relationship>("relationships", "relationship");

// ---------------------------------------------------------------- fallbacks for not-yet-written structural records
// Groups and categories always exist structurally (from the taxonomy) so navigation works while content is written.
const groupById = new Map(groupsRaw.map((g) => [g.id, g]));
const catById = new Map(categoriesRaw.map((c) => [c.id, c]));

// ---------------------------------------------------------------- references
const refs = new Map<string, ReferenceRecord>();
const verificationFile = path.join(CONTENT, "references/verification.json");
const verification: Record<string, ReferenceRecord["verification"]> = fs.existsSync(verificationFile) ? JSON.parse(fs.readFileSync(verificationFile, "utf8")).results ?? {} : {};
function registerRefs(list: S.ReferenceInput[] | undefined, citedBy: string): string[] {
  const ids: string[] = [];
  for (const r of list ?? []) {
    const key = referenceKey(r);
    const id = `ref-${crypto.createHash("sha1").update(key).digest("hex").slice(0, 10)}`;
    const existing = refs.get(id);
    if (existing) { if (!existing.citedBy.includes(citedBy)) existing.citedBy.push(citedBy); }
    else refs.set(id, { ...r, id, verification: verification[key] ?? { status: "not_checked" }, citedBy: [citedBy] });
    ids.push(id);
  }
  return [...new Set(ids)];
}

// ---------------------------------------------------------------- relationships
const relationships: RelationshipRec[] = [];
const relKeys = new Set<string>();
function rel(sourceId: string, relationshipType: S.Relationship["relationshipType"], targetId: string, explanation: string, verificationStatus: S.Relationship["verificationStatus"] = "pending_review") {
  const key = `${sourceId}|${relationshipType}|${targetId}`;
  if (relKeys.has(key) || sourceId === targetId) return;
  relKeys.add(key);
  relationships.push({ id: `rel-${crypto.createHash("sha1").update(key).digest("hex").slice(0, 12)}`, sourceId, targetId, relationshipType, explanation, sourceReferenceIds: [], verificationStatus, derived: true });
}

// ---------------------------------------------------------------- names
const names = new Map<string, string>();
const nm = (id: string) => names.get(id) ?? id;
for (const c of taxonomy.categories) names.set(c.id, c.name);
for (const g of taxonomy.groups) names.set(g.id, g.name);
for (const d of taxonomy.disciplines) names.set(d.id, d.name);
for (const x of [...conceptsRaw, ...mathRaw, ...methodsRaw, ...enginesRaw, ...industriesRaw, ...tools, ...datasets, ...principles]) names.set(x.id, x.name);
for (const x of [...problems, ...projects, ...pathsRaw]) names.set(x.id, x.title);
for (const m of methodsRaw) for (const t of m.techniques) names.set(t.id, t.name);
const exists = (id: string) => names.has(id);

// ---------------------------------------------------------------- disciplines
const groupOfCat = new Map<string, string>(taxonomy.categories.map((c: { id: string; groupId: string }) => [c.id, c.groupId]));
const disciplines: DisciplineRec[] = disciplinesRaw.map((d) => ({
  ...d,
  groupId: groupOfCat.get(d.primaryCategoryId) ?? "group-fundamental",
  referenceIds: registerRefs(d.references, d.id),
  applicationIds: [], problemIds: [], projectIds: [], principleIds: [], datasetIds: [],
}));
const discById = new Map(disciplines.map((d) => [d.id, d]));

// concepts: union parents from disciplines' conceptIds
const conceptParents = new Map<string, Set<string>>();
for (const d of disciplines) for (const c of d.conceptIds) {
  if (!conceptParents.has(c)) conceptParents.set(c, new Set());
  conceptParents.get(c)!.add(d.id);
}
const concepts: ConceptRec[] = conceptsRaw.map((c) => {
  const parents = new Set([...(c.parentDisciplineIds ?? []).filter((p) => discById.has(p)), ...(conceptParents.get(c.id) ?? [])]);
  return { ...c, parentDisciplineIds: [...parents], referenceIds: registerRefs(c.references, c.id) };
});

// industries & applications
const applications: ApplicationRec[] = [];
const industries: IndustryRec[] = industriesRaw.map((ind) => {
  const { applications: apps, ...rest } = ind;
  for (const a of apps) {
    applications.push({ ...a, industryId: ind.id, slug: a.id.replace(/^application-/, "") });
    discById.get(a.disciplineId)?.applicationIds.push(a.id);
    names.set(a.id, a.title);
  }
  return { ...rest, applicationIds: apps.map((a) => a.id), disciplineIds: [...new Set(apps.map((a) => a.disciplineId))], problemIds: [] };
});
const indById = new Map(industries.map((i) => [i.id, i]));
for (const d of disciplines) for (const i of d.industries) {
  const ind = indById.get(i.id);
  if (ind && !ind.disciplineIds.includes(d.id)) ind.disciplineIds.push(d.id);
}
for (const p of problems) {
  for (const did of p.disciplineIds) discById.get(did)?.problemIds.push(p.id);
  for (const iid of p.industryIds) indById.get(iid)?.problemIds.push(p.id);
}
for (const p of projects) for (const did of p.disciplineIds) discById.get(did)?.projectIds.push(p.id);
for (const pr of principles) for (const a of pr.applications) if (a.disciplineId) { const d = discById.get(a.disciplineId); if (d && !d.principleIds.includes(pr.id)) d.principleIds.push(pr.id); }
for (const ds of datasets) for (const did of ds.disciplineIds) discById.get(did)?.datasetIds.push(ds.id);

// methods & algorithms
const algorithms: AlgorithmRec[] = [];
const methods: MethodRec[] = methodsRaw.map((m) => {
  for (const t of m.techniques) algorithms.push({ ...t, methodId: m.id, slug: t.id.replace(/^algorithm-/, "") });
  return { ...m, referenceIds: registerRefs(m.references, m.id), disciplineIds: disciplines.filter((d) => d.methodIds.includes(m.id)).map((d) => d.id), problemIds: problems.filter((p) => p.methodIds.includes(m.id)).map((p) => p.id) };
});
const math: MathRec[] = mathRaw.map((m) => ({ ...m, disciplineIds: disciplines.filter((d) => d.mathematicalFoundationIds.includes(m.id)).map((d) => d.id), methodIds: methods.filter((x) => x.mathematicalFoundationIds.includes(m.id)).map((x) => x.id) }));
const engines: EngineRec[] = enginesRaw.map((e) => ({ ...e, disciplineIds: disciplines.filter((d) => d.engineIds.includes(e.id)).map((d) => d.id) }));
const paths: PathRec[] = pathsRaw.map((p) => ({ ...p, referenceIds: registerRefs(p.books, p.id) }));

// categories & groups (fall back to taxonomy names when a category record is missing)
const categories: CategoryRec[] = taxonomy.categories.map((tc: { id: string; number: number; name: string; slug: string; groupId: string }) => {
  const c = catById.get(tc.id);
  const allDisc = disciplines.filter((d) => d.categoryIds.includes(tc.id));
  const conceptSet = new Set(allDisc.flatMap((d) => d.conceptIds));
  const base = c ?? {
    id: tc.id, number: tc.number, slug: tc.slug, name: tc.name, groupId: tc.groupId, icon: "Layers", classification: "", definition: "", introduction: "", technicalOverview: "", whyItMatters: "",
    problemsAddressed: [], mathematicalFoundationIds: [], methodIds: [], industryIds: [], applications: [], relatedCategoryIds: [], learningRecommendations: [], references: [], keywords: [],
    verificationStatus: "pending_review" as const, lastReviewed: "2026-12-16", contentVersion: 1,
  };
  return {
    ...base,
    referenceIds: registerRefs(base.references, tc.id),
    disciplineIds: allDisc.map((d) => d.id),
    primaryDisciplineIds: allDisc.filter((d) => d.primaryCategoryId === tc.id).map((d) => d.id),
    conceptCount: [...conceptSet].filter(exists).length,
    groupName: names.get(tc.groupId) ?? "",
  } as CategoryRec;
});
const groups: GroupRec[] = taxonomy.groups.map((tg: { id: string; key: string; name: string; categoryIds: string[] }) => {
  const g = groupById.get(tg.id) ?? { id: tg.id, key: tg.key, name: tg.name, slug: tg.key, color: "indigo", icon: "Layers", summary: "", description: "", categoryIds: tg.categoryIds };
  const disc = disciplines.filter((d) => d.groupId === tg.id);
  return { ...g, disciplineCount: disc.length, conceptCount: new Set(disc.flatMap((d) => d.conceptIds)).size };
});

// ---------------------------------------------------------------- derived relationships (with explanations)
for (const c of categories) rel(c.id, "PART_OF", c.groupId, `${c.name} is one of the categories in the ${nm(c.groupId)} group of the atlas taxonomy.`, "verified");
for (const c of categories) for (const r of c.relatedCategoryIds) rel(c.id, "RELATED_TO", r, `${c.name} and ${nm(r)} share methods, data or application areas (listed as related categories).`);
for (const d of disciplines) {
  rel(d.id, "SUBFIELD_OF", d.primaryCategoryId, `${d.name} is classified under ${nm(d.primaryCategoryId)} as its primary category.`, "verified");
  for (const c of d.categoryIds) if (c !== d.primaryCategoryId) rel(d.id, "PART_OF", c, `${d.name} is also listed in ${nm(c)} in the source taxonomy.`, "verified");
  for (const r of d.relatedDisciplines) rel(d.id, "RELATED_TO", r.id, r.explanation);
  for (const m of d.methodIds) rel(d.id, "USES_METHOD", m, `${d.name} relies on ${nm(m).toLowerCase()} among its core computational methods.`);
  for (const i of d.industries) rel(d.id, "APPLIED_IN", i.id, i.explanation);
  for (const m of d.mathematicalFoundationIds) rel(d.id, "BASED_ON", m, `${nm(m)} is part of the mathematical foundation of ${d.name.toLowerCase()}.`);
  for (const t of d.toolIds) rel(d.id, "IMPLEMENTED_BY", t, `${nm(t)} is commonly used to implement ${d.name.toLowerCase()} workflows.`);
  for (const c of d.conceptIds) rel(c, "PART_OF", d.id, `${nm(c)} is an important subconcept of ${d.name.toLowerCase()}.`);
  for (const p of d.prerequisiteIds) rel(p, "PREREQUISITE_OF", d.id, `${nm(p)} is recommended background before studying ${d.name.toLowerCase()}.`);
  for (const e of d.engineIds) rel(d.id, "SUPPORTED_BY", e, `${d.name} could be served by the proposed ${nm(e).toLowerCase()} (a future integration target, not yet implemented).`);
}
for (const c of concepts) {
  for (const r of c.relatedConceptIds) rel(c.id, "RELATED_TO", r, `${c.name} and ${nm(r)} are closely related concepts.`);
  for (const m of c.methodIds) rel(c.id, "USES_METHOD", m, `${c.name} is applied or computed using ${nm(m).toLowerCase()}.`);
}
for (const m of methods) {
  for (const t of m.techniques) rel(t.id, "PART_OF", m.id, `${t.name} is a technique within the ${m.name.toLowerCase()} method family.`, "verified");
  for (const r of m.relatedMethodIds) rel(m.id, "RELATED_TO", r, `${m.name} is frequently combined with or compared to ${nm(r).toLowerCase()}.`);
  for (const x of m.mathematicalFoundationIds) rel(m.id, "BASED_ON", x, `${m.name} is built on ${nm(x).toLowerCase()}.`);
  for (const t of m.toolIds) rel(m.id, "IMPLEMENTED_BY", t, `${nm(t)} provides implementations of ${m.name.toLowerCase()}.`);
  for (const i of m.industryIds) rel(m.id, "APPLIED_IN", i, `${m.name} is used in ${nm(i).toLowerCase()} (see the method's applications).`);
}
for (const x of math) for (const p of x.prerequisiteIds) rel(p, "PREREQUISITE_OF", x.id, `${nm(p)} is prerequisite knowledge for ${x.name.toLowerCase()}.`);
for (const e of engines) for (const m of e.methodIds) rel(e.id, "USES_METHOD", m, `The proposed ${e.name.toLowerCase()} would implement ${nm(m).toLowerCase()}.`);
for (const i of industriesRaw) {
  for (const r of i.relatedIndustries) rel(i.id, "RELATED_TO", r.id, r.explanation);
  for (const m of i.methodIds) rel(i.id, "USES_METHOD", m, `${i.name} commonly applies ${nm(m).toLowerCase()}.`);
}
for (const a of applications) {
  rel(a.industryId, "HAS_APPLICATION", a.id, a.description);
  rel(a.disciplineId, "HAS_APPLICATION", a.id, a.explanation);
  for (const m of a.methodIds) rel(a.id, "USES_METHOD", m, a.method);
}
for (const p of problems) {
  for (const d of p.disciplineIds) rel(d, "ADDRESSES", p.id, `${nm(d)} offers approaches to the problem "${p.title}".`);
  for (const m of p.methodIds) rel(m, "SOLVES", p.id, `${nm(m)} is a recommended approach for "${p.title}".`);
  for (const i of p.industryIds) rel(p.id, "APPLIED_IN", i, `"${p.title}" is a recurring problem in ${nm(i).toLowerCase()}.`);
}
for (const t of tools) {
  for (const a of t.alternatives) rel(t.id, "SIMILAR_TO", a, `${t.name} and ${nm(a)} serve overlapping purposes and are common alternatives.`);
  for (const d of t.disciplineIds) rel(d, "IMPLEMENTED_BY", t.id, `${t.name} is used in ${nm(d).toLowerCase()}.`);
  for (const m of t.methodIds) rel(m, "IMPLEMENTED_BY", t.id, `${t.name} implements ${nm(m).toLowerCase()}.`);
}
for (const ds of datasets) for (const d of ds.disciplineIds) rel(d, "REQUIRES", ds.id, `${nm(d)} research commonly draws on the ${ds.name} dataset.`);
for (const p of projects) {
  for (const d of p.disciplineIds) rel(p.id, "RELATED_TO", d, `The project "${p.title}" practices ${nm(d).toLowerCase()}.`);
  for (const m of p.methodIds) rel(p.id, "USES_METHOD", m, `The project "${p.title}" applies ${nm(m).toLowerCase()}.`);
  for (const m of p.mathPrerequisiteIds) rel(p.id, "REQUIRES", m, `The project "${p.title}" requires ${nm(m).toLowerCase()}.`);
}
for (const pr of principles) {
  for (const r of pr.relatedPrincipleIds) rel(pr.id, "RELATED_TO", r, `${pr.name} and ${nm(r)} are related universal principles.`);
  for (const a of pr.applications) if (a.disciplineId) rel(a.disciplineId, "SHARES_PRINCIPLE_WITH", pr.id, `${a.title}: ${a.modeled}`);
  for (const m of pr.methodIds) rel(pr.id, "USES_METHOD", m, `${pr.name} is commonly analyzed with ${nm(m).toLowerCase()}.`);
}
for (const r of extraRelationships) { if (!relKeys.has(`${r.sourceId}|${r.relationshipType}|${r.targetId}`)) { relKeys.add(`${r.sourceId}|${r.relationshipType}|${r.targetId}`); relationships.push({ ...r, derived: false }); } }

// Resolve merged/reclassified taxonomy ids to their canonical record, then drop relationships whose
// endpoints have no record yet (e.g. a related discipline that is still awaiting its full write-up).
const realIds = new Set<string>();
for (const list of [groups, categories, disciplines, concepts, math, methods, algorithms, engines, industries, applications, problems, tools, datasets, projects, paths, principles] as { id: string }[][]) for (const r of list) realIds.add(r.id);
const mergedTo = new Map<string, string>();
for (const m of taxonomy.importMapping as { sourceName: string; resolution: string; targetId: string }[]) if (m.resolution !== "canonical") mergedTo.set(`discipline-${slugify(m.sourceName)}`, m.targetId);
const canon = (id: string) => (realIds.has(id) ? id : mergedTo.get(id) ?? id);
const finalRels: RelationshipRec[] = [];
const finalKeys = new Set<string>();
let droppedRels = 0;
for (const r0 of relationships) {
  const r = { ...r0, sourceId: canon(r0.sourceId), targetId: canon(r0.targetId) };
  const key = `${r.sourceId}|${r.relationshipType}|${r.targetId}`;
  if (!realIds.has(r.sourceId) || !realIds.has(r.targetId) || r.sourceId === r.targetId) { droppedRels++; continue; }
  if (finalKeys.has(key)) continue;
  finalKeys.add(key);
  finalRels.push(r);
}
if (droppedRels) issues.push({ level: "warning", file: "relationships", message: `${droppedRels} relationship(s) not published because an endpoint has no record yet` });

// ---------------------------------------------------------------- aliases (redirects) and verification status
const aliases: Record<string, string> = {};
for (const d of disciplines) for (const a of d.aliases) { const s = slugify(a); if (s && s !== d.slug) aliases[`discipline:${s}`] = d.id; }
for (const m of taxonomy.importMapping) if (m.resolution !== "canonical") aliases[`discipline:${slugify(m.sourceName)}`] = m.targetId;
for (const c of concepts) for (const a of c.aliases) { const s = slugify(a); if (s && s !== c.slug) aliases[`concept:${s}`] = c.id; }
for (const [k, v] of Object.entries(aliases)) if (!realIds.has(v)) delete aliases[k];

// A record is "partially_verified" when at least one cited reference was matched in Crossref.
const refStatus = (ids: string[]) => ids.some((id) => refs.get(id)?.verification.status === "verified");
for (const list of [disciplines, concepts, methods, categories, paths] as { referenceIds: string[]; verificationStatus: string }[][]) {
  for (const r of list) if (r.verificationStatus === "pending_review" && refStatus(r.referenceIds)) r.verificationStatus = "partially_verified";
}

const kb: KnowledgeBase = {
  version: "1.0.0",
  generatedAt: new Date().toISOString(),
  groups, categories, disciplines, concepts, math, methods, algorithms, engines, industries, applications, problems, tools, datasets, projects, paths, principles,
  references: [...refs.values()],
  relationships: finalRels,
  importMapping: taxonomy.importMapping,
  aliases,
  buildIssues: issues,
};

fs.mkdirSync(path.join(ROOT, "generated"), { recursive: true });
fs.mkdirSync(path.join(ROOT, "public/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "generated/kb.json"), JSON.stringify(kb));
fs.writeFileSync(path.join(ROOT, "public/data/search-docs.json"), JSON.stringify(buildSearchDocs(kb)));
fs.writeFileSync(path.join(ROOT, "public/data/graph.json"), JSON.stringify(buildCompactGraph(kb)));
// Compact discipline data for the client-side comparison view (works on static hosts).
{
  const nameOf = new Map<string, string>();
  for (const coll of [categories, concepts, math, methods, industries, tools] as { id: string; name: string }[][]) for (const r of coll) nameOf.set(r.id, r.name);
  const names: Record<string, string> = {};
  const compare = disciplines.map((d) => {
    const ids = [...d.conceptIds, ...d.methodIds, ...d.mathematicalFoundationIds, ...d.industries.map((i) => i.id), ...d.toolIds, d.primaryCategoryId];
    for (const id of ids) { const n = nameOf.get(id); if (n) names[id] = n; }
    return {
      id: d.id, slug: d.slug, name: d.name, summary: d.summary, studies: d.studies, primaryCategoryId: d.primaryCategoryId,
      inputs: d.inputs, outputs: d.outputs, algorithms: d.algorithms, applications: d.applications,
      computationalRequirements: d.computationalRequirements, difficulty: d.difficulty, prerequisites: d.prerequisites,
      careers: d.careers, limitations: d.limitations, conceptIds: d.conceptIds, methodIds: d.methodIds,
      mathematicalFoundationIds: d.mathematicalFoundationIds, industryIds: d.industries.map((i) => i.id), toolIds: d.toolIds,
    };
  });
  fs.writeFileSync(path.join(ROOT, "public/data/compare.json"), JSON.stringify({ disciplines: compare, names }));
}
const stats = computeStatistics(kb);
fs.writeFileSync(path.join(ROOT, "public/data/kb-stats.json"), JSON.stringify(stats, null, 2));
console.log(`Knowledge base compiled: ${JSON.stringify(stats.counts)}`);
if (issues.length) console.log(`${issues.length} record(s) skipped or flagged during build (run npm run content:validate for details).`);

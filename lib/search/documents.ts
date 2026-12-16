import type { KnowledgeBase } from "../content/types";
import { hrefFor } from "../content/links";

/** Compact search document shared by client-side MiniSearch and the server search API. */
export type SearchDoc = {
  id: string;
  t: string; // entity type
  n: string; // name / title
  s: string; // short summary
  a: string; // aliases, acronyms, alternative names
  k: string; // keywords
  x: string; // extra searchable text (synonyms, algorithms, equation names)
  u: string; // url
  f: { g?: string; c?: string; i?: string[]; d?: string; m?: string[]; mt?: string[]; l?: string[]; lic?: string; dt?: string[]; at?: string };
};

const clip = (s: string, n = 180) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function buildSearchDocs(kb: KnowledgeBase): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const catGroup = new Map(kb.categories.map((c) => [c.id, c.groupId]));
  const methodSlug = new Map(kb.methods.map((m) => [m.id, m.slug]));
  const indSlug = new Map(kb.industries.map((i) => [i.id, i.slug]));
  for (const g of kb.groups) docs.push({ id: g.id, t: "group", n: g.name, s: clip(g.summary), a: "", k: "", x: "", u: hrefFor(g.id), f: { g: g.id } });
  for (const c of kb.categories) docs.push({ id: c.id, t: "category", n: c.name, s: clip(c.definition), a: "", k: c.keywords.join(" "), x: c.applications.join(" "), u: hrefFor(c.id), f: { g: c.groupId, c: c.id, m: c.methodIds, i: c.industryIds } });
  for (const d of kb.disciplines)
    docs.push({
      id: d.id, t: "discipline", n: d.name, s: clip(d.summary), a: [d.acronym, ...d.aliases].filter(Boolean).join(" | "), k: d.keywords.join(" "),
      x: [...d.uses, ...d.problemsSolved, ...d.algorithms, ...d.equations.map((e) => e.name)].join(" "), u: hrefFor(d.id),
      f: { g: d.groupId, c: d.primaryCategoryId, i: d.industries.map((i) => i.id), d: d.difficulty, m: d.methodIds, mt: d.mathematicalFoundationIds, at: "discipline" },
    });
  const discGroup = new Map(kb.disciplines.map((d) => [d.id, d.groupId]));
  for (const c of kb.concepts)
    docs.push({
      id: c.id, t: "concept", n: c.name, s: clip(c.plainDefinition), a: c.aliases.join(" "), k: c.keywords.join(" "),
      x: [c.mathematicalRepresentation?.name ?? "", c.example].join(" "), u: hrefFor(c.id),
      f: { g: discGroup.get(c.parentDisciplineIds[0] ?? ""), d: c.difficulty, i: c.industryIds, m: c.methodIds },
    });
  for (const m of kb.methods) docs.push({ id: m.id, t: "method", n: m.name, s: clip(m.definition), a: "", k: m.keywords.join(" "), x: m.techniques.map((t) => t.name).join(" "), u: hrefFor(m.id), f: { d: m.difficulty, i: m.industryIds, m: [m.id], mt: m.mathematicalFoundationIds } });
  for (const a of kb.algorithms) docs.push({ id: a.id, t: "algorithm", n: a.name, s: clip(a.description), a: "", k: "", x: a.useCase, u: hrefFor(a.id, { methodSlug: methodSlug.get(a.methodId) }), f: { m: [a.methodId] } });
  for (const x of kb.math) docs.push({ id: x.id, t: "math", n: x.name, s: clip(x.summary), a: "", k: x.keywords.join(" "), x: x.equations.map((e) => e.name).join(" "), u: hrefFor(x.id), f: { d: x.difficulty } });
  for (const i of kb.industries) docs.push({ id: i.id, t: "industry", n: i.name, s: clip(i.overview), a: "", k: i.keywords.join(" "), x: i.problems.join(" "), u: hrefFor(i.id), f: { i: [i.id], m: i.methodIds } });
  for (const a of kb.applications) docs.push({ id: a.id, t: "application", n: a.title, s: clip(a.description), a: "", k: "", x: `${a.method} ${a.explanation}`, u: hrefFor(a.id, { industrySlug: indSlug.get(a.industryId) }), f: { i: [a.industryId], g: discGroup.get(a.disciplineId), m: a.methodIds, at: "industry-application" } });
  for (const p of kb.problems) docs.push({ id: p.id, t: "problem", n: p.title, s: clip(p.description), a: p.synonyms.join(" | "), k: p.keywords.join(" "), x: [...p.approaches, ...p.algorithms].join(" "), u: hrefFor(p.id), f: { i: p.industryIds, m: p.methodIds, g: discGroup.get(p.disciplineIds[0]) } });
  for (const t of kb.tools) docs.push({ id: t.id, t: "tool", n: t.name, s: clip(t.description), a: t.install ?? "", k: t.keywords.join(" "), x: `${t.purpose} ${t.domain} ${t.kind}`, u: hrefFor(t.id), f: { l: t.languages, lic: t.licenseType, m: t.methodIds, i: t.industryIds } });
  for (const d of kb.datasets) docs.push({ id: d.id, t: "dataset", n: d.name, s: clip(d.description), a: d.provider, k: d.keywords.join(" "), x: d.dataTypes.join(" "), u: hrefFor(d.id), f: { dt: d.dataTypes, i: d.industryIds } });
  for (const p of kb.projects) docs.push({ id: p.id, t: "project", n: p.title, s: clip(p.description), a: "", k: p.keywords.join(" "), x: p.problemStatement, u: hrefFor(p.id), f: { d: p.difficulty, m: p.methodIds, i: p.industryIds, g: discGroup.get(p.disciplineIds[0]), at: "project" } });
  for (const p of kb.paths) docs.push({ id: p.id, t: "path", n: p.title, s: clip(p.description), a: "", k: p.keywords.join(" "), x: p.objectives.join(" "), u: hrefFor(p.id), f: { d: p.difficulty } });
  for (const p of kb.principles) docs.push({ id: p.id, t: "principle", n: p.name, s: clip(p.summary), a: "", k: p.keywords.join(" "), x: p.applications.map((a) => `${a.domain} ${a.title}`).join(" "), u: hrefFor(p.id), f: { m: p.methodIds } });
  for (const e of kb.engines) docs.push({ id: e.id, t: "engine", n: e.name, s: clip(e.purpose), a: "", k: "", x: e.modelFamilies.join(" "), u: hrefFor(e.id), f: { m: e.methodIds } });
  void catGroup;
  return docs;
}

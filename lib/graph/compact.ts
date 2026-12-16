import type { KnowledgeBase } from "../content/types";

/**
 * Compact graph for the browser: nodes as [id, label, typeIndex, groupIndex] and edges as
 * [sourceIndex, targetIndex, relTypeIndex]. Edge explanations are fetched on demand from the API.
 */
export type CompactGraph = {
  nodeTypes: string[];
  relTypes: string[];
  groups: string[];
  nodes: [string, string, number, number][];
  edges: [number, number, number][];
};

export function buildCompactGraph(kb: KnowledgeBase): CompactGraph {
  const nodeTypes: string[] = [];
  const relTypes: string[] = [];
  const groups = kb.groups.map((g) => g.id);
  const idx = new Map<string, number>();
  const nodes: CompactGraph["nodes"] = [];
  const typeIndex = (t: string) => { let i = nodeTypes.indexOf(t); if (i < 0) { nodeTypes.push(t); i = nodeTypes.length - 1; } return i; };
  const discGroup = new Map(kb.disciplines.map((d) => [d.id, d.groupId]));
  const catGroup = new Map(kb.categories.map((c) => [c.id, c.groupId]));
  const add = (id: string, label: string, type: string, group?: string) => {
    if (idx.has(id)) return;
    idx.set(id, nodes.length);
    nodes.push([id, label, typeIndex(type), group ? groups.indexOf(group) : -1]);
  };
  kb.groups.forEach((g) => add(g.id, g.name, "group", g.id));
  kb.categories.forEach((c) => add(c.id, c.name, "category", c.groupId));
  kb.disciplines.forEach((d) => add(d.id, d.name, "discipline", d.groupId));
  kb.concepts.forEach((c) => add(c.id, c.name, "concept", discGroup.get(c.parentDisciplineIds[0] ?? "")));
  kb.math.forEach((m) => add(m.id, m.name, "math"));
  kb.methods.forEach((m) => add(m.id, m.name, "method"));
  kb.algorithms.forEach((a) => add(a.id, a.name, "algorithm"));
  kb.industries.forEach((i) => add(i.id, i.name, "industry"));
  kb.applications.forEach((a) => add(a.id, a.title, "application", discGroup.get(a.disciplineId)));
  kb.problems.forEach((p) => add(p.id, p.title, "problem"));
  kb.tools.forEach((t) => add(t.id, t.name, "tool"));
  kb.datasets.forEach((d) => add(d.id, d.name, "dataset"));
  kb.projects.forEach((p) => add(p.id, p.title, "project"));
  kb.principles.forEach((p) => add(p.id, p.name, "principle"));
  kb.engines.forEach((e) => add(e.id, e.name, "engine"));
  void catGroup;
  const edges: CompactGraph["edges"] = [];
  for (const r of kb.relationships) {
    const s = idx.get(r.sourceId), t = idx.get(r.targetId);
    if (s === undefined || t === undefined) continue;
    let ri = relTypes.indexOf(r.relationshipType);
    if (ri < 0) { relTypes.push(r.relationshipType); ri = relTypes.length - 1; }
    edges.push([s, t, ri]);
  }
  return { nodeTypes, relTypes, groups, nodes, edges };
}

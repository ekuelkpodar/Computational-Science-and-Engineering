import type { CompactGraph } from "./compact";

/** Undirected adjacency index over the compact graph. */
export type GraphIndex = { byId: Map<string, number>; adj: number[][]; neighbors: (i: number) => number[] };
export function buildGraphIndex(g: CompactGraph): GraphIndex {
  const byId = new Map(g.nodes.map((n, i) => [n[0], i]));
  const adj: number[][] = g.nodes.map(() => []);
  for (const [s, t] of g.edges) { adj[s].push(t); adj[t].push(s); }
  for (let i = 0; i < adj.length; i++) adj[i] = [...new Set(adj[i])];
  return { byId, adj, neighbors: (i) => adj[i] ?? [] };
}
/** Unweighted shortest path by breadth-first search; returns node indices or null. */
export function shortestPath(idx: GraphIndex, from: number, to: number, maxDepth = 12): number[] | null {
  if (from === to) return [from];
  const prev = new Map<number, number>([[from, -1]]);
  let frontier = [from];
  for (let depth = 0; depth < maxDepth && frontier.length; depth++) {
    const next: number[] = [];
    for (const u of frontier) for (const v of idx.adj[u]) {
      if (prev.has(v)) continue;
      prev.set(v, u);
      if (v === to) {
        const path = [to];
        let c = u;
        while (c !== -1) { path.unshift(c); c = prev.get(c)!; }
        return path;
      }
      next.push(v);
    }
    frontier = next;
  }
  return null;
}
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Serialize nodes/edges as GraphML (readable by Gephi, Cytoscape desktop, yEd, NetworkX). */
export function toGraphML(nodes: { id: string; label: string; type: string }[], edges: { source: string; target: string; rel: string; explanation?: string }[]): string {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<graphml xmlns="http://graphml.graphdrawing.org/xmlns">',
    '  <key id="label" for="node" attr.name="label" attr.type="string"/>',
    '  <key id="type" for="node" attr.name="type" attr.type="string"/>',
    '  <key id="rel" for="edge" attr.name="relationshipType" attr.type="string"/>',
    '  <key id="expl" for="edge" attr.name="explanation" attr.type="string"/>',
    '  <graph id="cse-atlas" edgedefault="directed">',
    ...nodes.map((n) => `    <node id="${esc(n.id)}"><data key="label">${esc(n.label)}</data><data key="type">${esc(n.type)}</data></node>`),
    ...edges.map((e, i) => `    <edge id="e${i}" source="${esc(e.source)}" target="${esc(e.target)}"><data key="rel">${esc(e.rel)}</data>${e.explanation ? `<data key="expl">${esc(e.explanation)}</data>` : ""}</edge>`),
    "  </graph>",
    "</graphml>",
  ].join("\n");
}

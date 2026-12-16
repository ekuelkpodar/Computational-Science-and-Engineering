"use client";
import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import type { Core, ElementDefinition } from "cytoscape";
import { Maximize2, RotateCcw, Download, Route, Plus, Minus, List as ListIcon, Network, Loader2, X, GitCompare } from "lucide-react";
import type { CompactGraph } from "@/lib/graph/compact";
import { Button, Badge } from "@/components/ui/primitives";
import { TYPE_LABELS, hrefFor } from "@/lib/content/links";
import { GROUP_STYLES } from "@/lib/ui/groups";
import { STATIC_SITE, withBase } from "@/lib/base-path";
import { shortestPath, toGraphML, type GraphIndex, buildGraphIndex } from "@/lib/graph/algorithms";

const TYPE_COLORS: Record<string, string> = {
  group: "#0f172a", category: "#475569", discipline: "#2563eb", concept: "#38bdf8", math: "#6366f1", method: "#8b5cf6", algorithm: "#c4b5fd",
  industry: "#f59e0b", application: "#fb923c", problem: "#f43f5e", tool: "#14b8a6", dataset: "#84cc16", project: "#10b981", principle: "#d946ef", engine: "#94a3b8",
};
export const VIEWS: { key: string; label: string; types: string[]; rels: string[]; layout: string; cap: number; description: string }[] = [
  { key: "taxonomy", label: "Complete taxonomy", types: ["group", "category", "discipline"], rels: ["PART_OF", "SUBFIELD_OF"], layout: "cose", cap: 260, description: "Groups → categories → disciplines (most connected disciplines first)." },
  { key: "categories", label: "Category hierarchy", types: ["group", "category"], rels: ["PART_OF", "RELATED_TO"], layout: "cose", cap: 100, description: "The seven groups, forty categories and their cross-links." },
  { key: "disciplines", label: "Discipline relationships", types: ["discipline"], rels: ["RELATED_TO"], layout: "cose", cap: 180, description: "Explained relationships between disciplines." },
  { key: "methods", label: "Method relationships", types: ["method", "algorithm"], rels: ["RELATED_TO", "PART_OF"], layout: "cose", cap: 400, description: "Method families, their algorithms and how methods combine." },
  { key: "industries", label: "Industry relationships", types: ["industry", "discipline"], rels: ["APPLIED_IN"], layout: "cose", cap: 220, description: "Which disciplines are applied in which industries." },
  { key: "math", label: "Mathematical dependencies", types: ["math", "method"], rels: ["PREREQUISITE_OF", "BASED_ON"], layout: "cose", cap: 200, description: "Mathematical prerequisites and the methods built on them." },
  { key: "prerequisites", label: "Learning prerequisites", types: ["math", "discipline", "method"], rels: ["PREREQUISITE_OF"], layout: "cose", cap: 220, description: "What to learn before what." },
  { key: "cross-industry", label: "Cross-industry applications", types: ["industry"], rels: ["RELATED_TO"], layout: "cose", cap: 100, description: "How industries depend on and resemble each other." },
  { key: "concepts", label: "Concept relationships", types: ["concept"], rels: ["RELATED_TO"], layout: "cose", cap: 220, description: "Related concepts across all disciplines." },
  { key: "software", label: "Software ecosystem", types: ["tool", "method"], rels: ["IMPLEMENTED_BY", "SIMILAR_TO"], layout: "cose", cap: 300, description: "Tools, alternatives and the methods they implement." },
];

type NodeInfo = { id: string; label: string; type: string };
type EdgeInfo = { source: string; target: string; rel: string; explanation?: string };

export default function GraphExplorer() {
  const sp = useSearchParams();
  const router = useRouter();
  const container = useRef<HTMLDivElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);
  const [data, setData] = useState<CompactGraph | null>(null);
  const [idx, setIdx] = useState<GraphIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState(sp.get("view") ?? (sp.get("focus") ? "focus" : "taxonomy"));
  const [focus, setFocus] = useState<string | null>(sp.get("focus"));
  const [types, setTypes] = useState<string[]>([]);
  const [rels, setRels] = useState<string[]>([]);
  const [visible, setVisible] = useState<Set<number>>(new Set());
  const [selected, setSelected] = useState<NodeInfo | null>(null);
  const [edge, setEdge] = useState<EdgeInfo | null>(null);
  const [search, setSearch] = useState("");
  const [pathFrom, setPathFrom] = useState<NodeInfo | null>(null);
  const [pathMsg, setPathMsg] = useState<string | null>(null);
  const [showList, setShowList] = useState(false);
  const [cap, setCap] = useState(0);

  // Load the compact graph lazily.
  useEffect(() => {
    fetch(withBase("/data/graph.json")).then((r) => r.json()).then((g: CompactGraph) => { setData(g); setIdx(buildGraphIndex(g)); }).catch((e) => setError(String(e)));
  }, []);

  // Compute the visible node set for a view (progressive: capped by degree, "load more" raises the cap).
  const applyView = useCallback((key: string, extraCap = 0) => {
    if (!data || !idx) return;
    if (key === "focus" && focus && idx.byId.has(focus)) {
      const i = idx.byId.get(focus)!;
      const s = new Set<number>([i, ...idx.neighbors(i)]);
      setVisible(s);
      setTypes(data.nodeTypes);
      setRels(data.relTypes);
      return;
    }
    const v = VIEWS.find((x) => x.key === key) ?? VIEWS[0];
    setTypes(v.types); setRels(v.rels);
    const relIdx = new Set(v.rels.map((r) => data.relTypes.indexOf(r)).filter((x) => x >= 0));
    const typeIdx = new Set(v.types.map((t) => data.nodeTypes.indexOf(t)).filter((x) => x >= 0));
    const deg = new Map<number, number>();
    for (const [s, t, r] of data.edges) {
      if (!relIdx.has(r) || !typeIdx.has(data.nodes[s][2]) || !typeIdx.has(data.nodes[t][2])) continue;
      deg.set(s, (deg.get(s) ?? 0) + 1); deg.set(t, (deg.get(t) ?? 0) + 1);
    }
    // Always include structural types (groups/categories/industries/methods/math) if present; rank the rest by degree.
    const always = data.nodes.map((n, i) => [n, i] as const).filter(([n]) => typeIdx.has(n[2]) && ["group", "category", "industry", "method", "math"].includes(data.nodeTypes[n[2]])).map(([, i]) => i);
    const ranked = [...deg.entries()].filter(([i]) => !always.includes(i)).sort((a, b) => b[1] - a[1]).map(([i]) => i);
    const limit = v.cap + extraCap;
    setVisible(new Set([...always, ...ranked.slice(0, Math.max(0, limit - always.length))]));
  }, [data, idx, focus]);

  // Recompute the visible node set when the view, cap or (asynchronously loaded) data changes.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { applyView(view, cap); }, [view, applyView, cap]);

  // Build elements for the visible set.
  const elements = useMemo<ElementDefinition[]>(() => {
    if (!data) return [];
    const typeSet = new Set(types), relSet = new Set(rels);
    const nodes: ElementDefinition[] = [];
    const vis = new Set<number>();
    for (const i of visible) {
      const [id, label, ti, gi] = data.nodes[i];
      const type = data.nodeTypes[ti];
      if (!typeSet.has(type) && !(view === "focus" && id === focus)) continue;
      vis.add(i);
      const groupColor = gi >= 0 ? GROUP_STYLES[data.groups[gi]]?.hex : undefined;
      nodes.push({ data: { id, label, type, color: type === "discipline" && groupColor ? groupColor : TYPE_COLORS[type] ?? "#64748b", size: type === "group" ? 46 : type === "category" ? 32 : type === "industry" || type === "method" ? 24 : 16 } });
    }
    const edges: ElementDefinition[] = [];
    for (const [s, t, r] of data.edges) {
      if (!vis.has(s) || !vis.has(t)) continue;
      const rel = data.relTypes[r];
      if (!relSet.has(rel)) continue;
      edges.push({ data: { id: `${s}-${t}-${r}`, source: data.nodes[s][0], target: data.nodes[t][0], rel } });
    }
    return [...nodes, ...edges];
  }, [data, visible, types, rels, view, focus]);

  // Render with Cytoscape (dynamically imported to keep it out of other bundles).
  const expand = (id: string) => {
    if (!idx) return;
    const i = idx.byId.get(id);
    if (i === undefined) return;
    setTypes(data!.nodeTypes); setRels(data!.relTypes);
    setVisible((v) => new Set([...v, ...idx.neighbors(i).slice(0, 80)]));
  };
  const onNodeDoubleTap = useEffectEvent((id: string) => expand(id));

  useEffect(() => {
    if (!container.current || !elements.length) return;
    let cancelled = false;
    import("cytoscape").then(({ default: cytoscape }) => {
      if (cancelled || !container.current) return;
      cyRef.current?.destroy();
      const css = getComputedStyle(document.documentElement);
      const fg = css.getPropertyValue("--fg").trim() || "#0f172a";
      const border = css.getPropertyValue("--border-strong").trim() || "#cbd5e1";
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const nodeCount = elements.filter((e) => !e.data.source).length;
      const cy = cytoscape({
        container: container.current,
        elements,
        wheelSensitivity: 0.25,
        minZoom: 0.05, maxZoom: 4,
        style: [
          { selector: "node", style: { "background-color": "data(color)", width: "data(size)", height: "data(size)", label: "data(label)", "font-size": 9, color: fg, "text-valign": "bottom", "text-margin-y": 3, "text-wrap": "ellipsis", "text-max-width": "120px", "min-zoomed-font-size": 7 } },
          { selector: "edge", style: { width: 1, "line-color": border, "curve-style": "haystack", opacity: 0.7 } },
          { selector: ".faded", style: { opacity: 0.12 } },
          { selector: ".hl", style: { "line-color": "#2563eb", width: 2, opacity: 1, "z-index": 10 } },
          { selector: "node.hl", style: { "border-width": 3, "border-color": "#2563eb" } },
          { selector: ".path", style: { "line-color": "#e11d48", "border-color": "#e11d48", "border-width": 3, width: 3, opacity: 1, "z-index": 20 } },
        ],
        layout: { name: "cose", animate: !reduce && nodeCount < 150, randomize: true, nodeRepulsion: () => 9000, idealEdgeLength: () => 60, numIter: nodeCount > 250 ? 600 : 1000, fit: true, padding: 30 } as cytoscape.LayoutOptions,
      });
      cy.on("tap", "node", (e) => {
        const n = e.target;
        cy.elements().removeClass("hl faded");
        const hood = n.closedNeighborhood();
        cy.elements().not(hood).addClass("faded");
        hood.addClass("hl");
        setSelected({ id: n.id(), label: n.data("label"), type: n.data("type") });
        setEdge(null);
      });
      cy.on("tap", "edge", (e) => {
        const ed = e.target;
        const info = { source: ed.data("source"), target: ed.data("target"), rel: ed.data("rel") };
        setEdge(info);
        if (STATIC_SITE) { setEdge({ ...info, explanation: "Open either endpoint's page to read the explanation of this relationship." }); return; }
        fetch(`/api/v1/relationships?source=${encodeURIComponent(info.source)}&target=${encodeURIComponent(info.target)}&type=${info.rel}`)
          .then((r) => r.json()).then((j) => setEdge({ ...info, explanation: j.data?.[0]?.explanation ?? "No explanation recorded." })).catch(() => undefined);
      });
      cy.on("tap", (e) => { if (e.target === cy) { cy.elements().removeClass("hl faded"); setSelected(null); setEdge(null); } });
      cy.on("dbltap", "node", (e) => onNodeDoubleTap(e.target.id()));
      cyRef.current = cy;
    });
    return () => { cancelled = true; };
  }, [elements]);
  useEffect(() => () => { cyRef.current?.destroy(); }, []);


  const collapse = (id: string) => {
    if (!idx) return;
    const i = idx.byId.get(id)!;
    setVisible((v) => {
      const next = new Set(v);
      for (const n of idx.neighbors(i)) {
        // Remove neighbors that are only connected (within the visible set) through this node.
        const others = idx.neighbors(n).filter((m) => m !== i && v.has(m));
        if (others.length === 0) next.delete(n);
      }
      return next;
    });
  };
  const doSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !search.trim()) return;
    const q = search.toLowerCase();
    const hit = data.nodes.find((n) => n[1].toLowerCase() === q) ?? data.nodes.find((n) => n[1].toLowerCase().includes(q));
    if (!hit) { setPathMsg(`No node matches “${search}”.`); return; }
    setFocus(hit[0]); setView("focus");
    router.replace(`/graph?focus=${hit[0]}`, { scroll: false });
  };
  const findPath = (target: NodeInfo) => {
    if (!pathFrom || !idx || !data) return;
    const p = shortestPath(idx, idx.byId.get(pathFrom.id)!, idx.byId.get(target.id)!);
    if (!p) { setPathMsg(`No path between ${pathFrom.label} and ${target.label}.`); return; }
    setTypes(data.nodeTypes); setRels(data.relTypes);
    setVisible((v) => new Set([...v, ...p]));
    setPathMsg(`Shortest path (${p.length - 1} steps): ${p.map((i) => data.nodes[i][1]).join(" → ")}`);
    setTimeout(() => {
      const cy = cyRef.current; if (!cy) return;
      cy.elements().removeClass("path");
      for (let k = 0; k < p.length; k++) {
        cy.getElementById(data.nodes[p[k]][0]).addClass("path");
        if (k > 0) cy.edges().filter((ed) => (ed.data("source") === data.nodes[p[k - 1]][0] && ed.data("target") === data.nodes[p[k]][0]) || (ed.data("target") === data.nodes[p[k - 1]][0] && ed.data("source") === data.nodes[p[k]][0])).addClass("path");
      }
    }, 600);
    setPathFrom(null);
  };
  const download = (name: string, content: string | Blob, type: string) => {
    const blob = content instanceof Blob ? content : new Blob([content], { type });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href);
  };
  const exportPNG = () => { const cy = cyRef.current; if (cy) download("cse-atlas-graph.png", cy.png({ output: "blob", full: true, scale: 2, bg: getComputedStyle(document.documentElement).getPropertyValue("--surface") }) as unknown as Blob, "image/png"); };
  const exportJSON = () => download("cse-atlas-graph.json", JSON.stringify({ nodes: elements.filter((e) => !e.data.source).map((e) => e.data), edges: elements.filter((e) => e.data.source).map((e) => e.data) }, null, 2), "application/json");
  const exportGraphML = () => download("cse-atlas-graph.graphml", toGraphML(elements.filter((e) => !e.data.source).map((e) => e.data as { id: string; label: string; type: string }), elements.filter((e) => e.data.source).map((e) => e.data as { source: string; target: string; rel: string })), "application/xml");
  const fullscreen = () => { if (document.fullscreenElement) document.exitFullscreen(); else wrapper.current?.requestFullscreen?.(); };

  if (error) return <p className="text-rose-600">Graph data could not be loaded: {error}</p>;
  if (!data) return <div className="flex h-[60vh] items-center justify-center text-fg-subtle"><Loader2 className="mr-2 h-5 w-5 animate-spin" />Loading knowledge graph…</div>;
  const nodeEls = elements.filter((e) => !e.data.source);
  const edgeEls = elements.filter((e) => e.data.source);
  const label = (id: string) => (idx ? data.nodes[idx.byId.get(id) ?? 0]?.[1] : id);

  return (
    <div className="grid gap-4 lg:grid-cols-[16rem_minmax(0,1fr)_18rem]" data-testid="graph-explorer">
      {/* Controls */}
      <div className="space-y-4">
        <form onSubmit={doSearch} className="flex gap-1">
          <label className="sr-only" htmlFor="graph-search">Search nodes</label>
          <input id="graph-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a node…" className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-surface px-2 text-sm" />
          <Button size="sm" type="submit">Go</Button>
        </form>
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">View</p>
          <ul className="space-y-0.5">
            {VIEWS.map((v) => (
              <li key={v.key}><button type="button" onClick={() => { setCap(0); setView(v.key); router.replace(`/graph?view=${v.key}`, { scroll: false }); }} aria-pressed={view === v.key}
                className={`w-full rounded-md px-2 py-1 text-left text-sm ${view === v.key ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-surface-2"}`}>{v.label}</button></li>
            ))}
            {focus && <li><button type="button" onClick={() => setView("focus")} aria-pressed={view === "focus"} className={`w-full rounded-md px-2 py-1 text-left text-sm ${view === "focus" ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-surface-2"}`}>Focus: {label(focus)}</button></li>}
          </ul>
          <p className="mt-2 text-xs text-fg-subtle">{VIEWS.find((v) => v.key === view)?.description ?? "Neighborhood of the focused node. Double-click any node to expand it."}</p>
        </div>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Node types</legend>
          <div className="flex flex-wrap gap-1">{data.nodeTypes.map((t) => (
            <label key={t} className="inline-flex cursor-pointer items-center gap-1 rounded border border-border px-1.5 py-0.5 text-xs">
              <input type="checkbox" className="h-3 w-3" checked={types.includes(t)} onChange={(e) => setTypes((x) => (e.target.checked ? [...x, t] : x.filter((y) => y !== t)))} />
              <span className="h-2 w-2 rounded-full" style={{ background: TYPE_COLORS[t] }} aria-hidden />{TYPE_LABELS[t] ?? t}
            </label>
          ))}</div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Relationship types</legend>
          <div className="flex max-h-40 flex-wrap gap-1 overflow-y-auto">{data.relTypes.map((r) => (
            <label key={r} className="inline-flex cursor-pointer items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[10px]">
              <input type="checkbox" className="h-3 w-3" checked={rels.includes(r)} onChange={(e) => setRels((x) => (e.target.checked ? [...x, r] : x.filter((y) => y !== r)))} />{r}
            </label>
          ))}</div>
        </fieldset>
      </div>

      {/* Canvas */}
      <div ref={wrapper} className="relative min-w-0 rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-1 border-b border-border p-2">
          <Badge tone="muted">{nodeEls.length} nodes · {edgeEls.length} edges</Badge>
          {view !== "focus" && <Button size="sm" variant="ghost" onClick={() => setCap((c) => c + 150)}><Plus className="h-3.5 w-3.5" />Load more</Button>}
          <span className="ml-auto flex flex-wrap gap-1">
            <Button size="sm" variant="ghost" onClick={() => cyRef.current?.layout({ name: "cose", animate: false } as cytoscape.LayoutOptions).run()} aria-label="Reset layout"><RotateCcw className="h-3.5 w-3.5" />Layout</Button>
            <Button size="sm" variant="ghost" onClick={fullscreen} aria-label="Full screen"><Maximize2 className="h-3.5 w-3.5" /></Button>
            <Button size="sm" variant="ghost" onClick={exportPNG}><Download className="h-3.5 w-3.5" />PNG</Button>
            <Button size="sm" variant="ghost" onClick={exportJSON}>JSON</Button>
            <Button size="sm" variant="ghost" onClick={exportGraphML}>GraphML</Button>
            <Button size="sm" variant="ghost" onClick={() => setShowList((s) => !s)} aria-pressed={showList}><ListIcon className="h-3.5 w-3.5" />{showList ? "Hide list" : "List view"}</Button>
          </span>
        </div>
        <div ref={container} className="h-[68vh] min-h-[420px] w-full" role="img" aria-label={`Knowledge graph showing ${nodeEls.length} nodes and ${edgeEls.length} relationships. Use the list view for an accessible alternative.`} />
        {pathMsg && <p className="border-t border-border p-2 text-xs text-fg-muted" role="status">{pathMsg} <button className="ml-2 text-accent" onClick={() => setPathMsg(null)}>dismiss</button></p>}
        {showList && (
          <div className="max-h-96 overflow-auto border-t border-border p-3 text-sm" data-testid="graph-list">
            <table className="w-full"><caption className="sr-only">Visible relationships</caption>
              <thead className="text-left text-xs uppercase text-fg-subtle"><tr><th className="py-1">Source</th><th>Relationship</th><th>Target</th></tr></thead>
              <tbody className="divide-y divide-border">{edgeEls.slice(0, 600).map((e) => (
                <tr key={e.data.id}><td className="py-1"><Link className="hover:text-accent" href={hrefFor(e.data.source!)}>{label(e.data.source!)}</Link></td><td className="font-mono text-[10px] text-fg-subtle">{e.data.rel}</td><td><Link className="hover:text-accent" href={hrefFor(e.data.target!)}>{label(e.data.target!)}</Link></td></tr>
              ))}</tbody>
            </table>
            {edgeEls.length > 600 && <p className="mt-2 text-xs text-fg-subtle">Showing the first 600 of {edgeEls.length} relationships.</p>}
          </div>
        )}
      </div>

      {/* Info panel */}
      <aside className="space-y-3" aria-live="polite">
        {!selected && !edge && <div className="rounded-xl border border-dashed border-border-strong p-4 text-sm text-fg-muted">Click a node to see details and highlight its connections; click an edge to read the relationship explanation. Double-click to expand a neighborhood. Drag nodes to rearrange; scroll to zoom.</div>}
        {selected && (
          <div className="rounded-xl border border-border bg-surface p-4" data-testid="graph-node-panel">
            <div className="flex items-start justify-between gap-2"><Badge tone="muted">{TYPE_LABELS[selected.type] ?? selected.type}</Badge><button onClick={() => setSelected(null)} aria-label="Close panel"><X className="h-4 w-4 text-fg-subtle" /></button></div>
            <h3 className="mt-2 font-semibold">{selected.label}</h3>
            <p className="mt-1 text-xs text-fg-subtle">{idx ? idx.neighbors(idx.byId.get(selected.id)!).length : 0} connections in the full graph</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <Link href={hrefFor(selected.id)} className="inline-flex h-8 items-center rounded-lg bg-accent px-2.5 text-xs font-medium text-accent-fg">Open page</Link>
              <Button size="sm" onClick={() => expand(selected.id)}><Plus className="h-3.5 w-3.5" />Expand</Button>
              <Button size="sm" onClick={() => collapse(selected.id)}><Minus className="h-3.5 w-3.5" />Collapse</Button>
              <Button size="sm" onClick={() => { setFocus(selected.id); setView("focus"); router.replace(`/graph?focus=${selected.id}`, { scroll: false }); }}><Network className="h-3.5 w-3.5" />Focus</Button>
              {pathFrom && pathFrom.id !== selected.id ? <Button size="sm" variant="primary" onClick={() => findPath(selected)}><Route className="h-3.5 w-3.5" />Path from {pathFrom.label.slice(0, 18)}</Button>
                : <Button size="sm" onClick={() => { setPathFrom(selected); setPathMsg(`Path start: ${selected.label}. Now select a target node.`); }}><Route className="h-3.5 w-3.5" />Shortest path…</Button>}
              {selected.type === "discipline" && pathFrom?.id !== selected.id && pathFrom?.type === "discipline" && <Link href={`/compare?d=${pathFrom.id.slice(11)},${selected.id.slice(11)}`} className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs"><GitCompare className="h-3.5 w-3.5" />Compare</Link>}
            </div>
          </div>
        )}
        {edge && (
          <div className="rounded-xl border border-border bg-surface p-4" data-testid="graph-edge-panel">
            <p className="font-mono text-[11px] text-accent">{edge.rel}</p>
            <p className="mt-1 text-sm font-medium">{label(edge.source)} → {label(edge.target)}</p>
            <p className="mt-2 text-sm text-fg-muted">{edge.explanation ?? "Loading explanation…"}</p>
          </div>
        )}
        <div className="rounded-xl border border-border bg-surface p-3 text-xs">
          <p className="mb-1 font-semibold uppercase tracking-wider text-fg-subtle">Legend</p>
          <ul className="grid grid-cols-2 gap-1">{Object.entries(TYPE_COLORS).map(([t, c]) => <li key={t} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} />{TYPE_LABELS[t] ?? t}</li>)}</ul>
          <p className="mt-2 text-fg-subtle">Discipline nodes are colored by scientific group.</p>
        </div>
      </aside>
    </div>
  );
}

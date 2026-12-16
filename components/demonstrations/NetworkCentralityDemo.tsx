"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  REFERENCE_GRAPHS, betweennessCentrality, brandesSingleSource, bfsDistances, computeCentrality, eigenvectorIterate, pageRank, pageRankIterate, rankNodes,
  type CentralityKind,
} from "@/lib/simulations/centrality";
import { adjacency, degrees, forceLayout } from "@/lib/simulations/graph";
import { DemoShell, LabCanvas, MetricsPanel, PlaybackControls, RangeControl, SelectControl, fmt, useAnimationLoop, useCanvas } from "./lab-kit";
import { drawNetwork, networkTransform, pickNode, rgb, sequential, type NetworkTransform } from "./plot";

const KINDS: { value: CentralityKind; label: string }[] = [
  { value: "degree", label: "Degree" },
  { value: "closeness", label: "Closeness" },
  { value: "betweenness", label: "Betweenness (Brandes)" },
  { value: "eigenvector", label: "Eigenvector (power iteration)" },
  { value: "pagerank", label: "PageRank (power iteration)" },
];

/** Step-by-step state of the selected algorithm, so Start animates the computation itself. */
interface Progress {
  step: number;
  total: number;
  values: Float64Array;
  residual: number;
  done: boolean;
}

interface ProgressView {
  step: number;
  total: number;
  residual: number;
  values: number[];
}
const viewOf = (p: Progress | null): ProgressView | null => (p ? { step: p.step, total: p.total, residual: p.residual, values: Array.from(p.values) } : null);

function startProgress(n: number, kind: CentralityKind): Progress {
  const init = kind === "eigenvector" ? 1 / Math.sqrt(n) : kind === "pagerank" ? 1 / n : 0;
  return { step: 0, total: kind === "eigenvector" || kind === "pagerank" ? Infinity : n, values: new Float64Array(n).fill(init), residual: NaN, done: false };
}

export default function NetworkCentralityDemo() {
  const [graphId, setGraphId] = useState("karate");
  const [kind, setKind] = useState<CentralityKind>("betweenness");
  const [damping, setDamping] = useState(0.85);
  const [running, setRunning] = useState(false);
  const [hover, setHover] = useState(-1);
  const ref = REFERENCE_GRAPHS.find((g) => g.id === graphId) ?? REFERENCE_GRAPHS[0];
  const g = ref.graph;
  const label = useCallback((i: number) => (ref.nodeLabel ? ref.nodeLabel(i) : String(i)), [ref]);
  const adj = useMemo(() => adjacency(g), [g]);
  const deg = useMemo(() => degrees(g), [g]);
  const layout = useMemo(() => forceLayout(g, 7, 400), [g]);
  const finalValues = useMemo(() => (kind === "pagerank" ? pageRank(g, damping).values : kind === "betweenness" ? betweennessCentrality(g) : computeCentrality(g, kind)), [g, kind, damping]);
  const progress = useRef<Progress | null>(null);
  /** Render-facing copy of the algorithm progress (the ref is the animation loop's working state). */
  const [view, setView] = useState<ProgressView | null>(null);
  const transform = useRef<NetworkTransform>({ ox: 0, oy: 0, s: 1 });
  const hoverRef = useRef(-1);
  const frame = useRef(0);

  const shown = (): ArrayLike<number> => progress.current?.values ?? finalValues;

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const vals = shown();
    let max = 0;
    for (let i = 0; i < g.n; i++) max = Math.max(max, vals[i]);
    const t = networkTransform({ x: 0, y: 0, w, h }, 22);
    transform.current = t;
    const hv = hoverRef.current;
    drawNetwork(ctx, t, g.edges, layout, c, (i) => {
      const f = max > 0 ? vals[i] / max : 0;
      return { r: 4 + 14 * Math.sqrt(f), fill: rgb(sequential(0.15 + 0.85 * f)), stroke: i === hv ? c.accent : c.surface };
    }, g.n, 0.7, hv >= 0 ? (a, b) => (a === hv || b === hv ? c.accent : null) : undefined);
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < g.n; i++) {
      const f = max > 0 ? vals[i] / max : 0;
      const r = 4 + 14 * Math.sqrt(f);
      const x = t.ox + layout.x[i] * t.s;
      const y = t.oy + layout.y[i] * t.s;
      if (r >= 9) {
        ctx.fillStyle = f > 0.6 ? "#111" : "#fff";
        ctx.fillText(label(i), x, y);
      } else if (g.n <= 40) {
        ctx.fillStyle = c.fgSubtle;
        ctx.fillText(label(i), x + r + 6, y - r - 2);
      }
    }
    const p = progress.current;
    if (p && !p.done) {
      ctx.fillStyle = c.fgMuted;
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(Number.isFinite(p.total) ? `computing: ${p.step}/${p.total}` : `iteration ${p.step}, residual ${fmt(p.residual, 2)}`, 8, 6);
    }
  });

  useEffect(() => {
    hoverRef.current = hover;
    redraw();
  }, [hover, redraw]);

  const resetTo = useCallback(
    (show: "final" | "start") => {
      progress.current = show === "final" ? null : startProgress(g.n, kind);
      redraw();
      setView(viewOf(progress.current));
    },
    [g.n, kind, redraw],
  );

  /** Parameter changes discard any partial computation and show the converged result. */
  const showFinal = () => {
    setRunning(false);
    progress.current = null;
    setView(null);
  };
  useEffect(() => {
    redraw();
  }, [g, finalValues, redraw]);

  const advance = (units: number): boolean => {
    if (!progress.current || progress.current.done) progress.current = startProgress(g.n, kind);
    const p = progress.current;
    for (let u = 0; u < units && !p.done; u++) {
      if (kind === "degree") {
        p.values[p.step] = deg[p.step];
      } else if (kind === "closeness") {
        const d = bfsDistances(adj, p.step);
        let sum = 0;
        let reach = 0;
        for (let k = 0; k < g.n; k++) if (d[k] > 0) {
          sum += d[k];
          reach++;
        }
        p.values[p.step] = sum > 0 ? (reach / sum) * (reach / (g.n - 1)) : 0;
      } else if (kind === "betweenness") {
        const acc = new Float64Array(g.n);
        brandesSingleSource(adj, p.step, acc);
        for (let k = 0; k < g.n; k++) p.values[k] += acc[k] / 2;
      } else if (kind === "eigenvector") {
        const r = eigenvectorIterate(adj, p.values);
        p.values = r.next;
        p.residual = r.change;
      } else {
        const r = pageRankIterate(adj, p.values, damping);
        p.values = r.next;
        p.residual = r.change;
      }
      p.step++;
      if (Number.isFinite(p.total) ? p.step >= p.total : p.residual < 1e-10 || p.step >= 500) p.done = true;
    }
    redraw();
    setView(viewOf(p));
    return !p.done;
  };

  useAnimationLoop(
    running,
    ({ reduced }) => {
      if (reduced) return advance(1000);
      frame.current++;
      return frame.current % 5 === 0 ? advance(1) : true;
    },
    () => setRunning(false),
  );

  const vals = view?.values ?? finalValues;
  const order = rankNodes(vals);
  const p = view;
  const kindLabel = KINDS.find((k) => k.value === kind)!.label;
  const density = (2 * g.edges.length) / (g.n * (g.n - 1));
  const unnormalised = kind === "betweenness";

  return (
    <DemoShell
      visual={
        <>
          <LabCanvas
            canvasRef={canvasRef}
            aspect="aspect-square sm:aspect-[4/3]"
            label={`${ref.label} drawn with a force-directed layout. Node size and colour show ${kindLabel} centrality. Most central nodes: ${order.slice(0, 3).map(label).join(", ")}.`}
            onPointerMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const i = pickNode(transform.current, layout, g.n, e.clientX - rect.left, e.clientY - rect.top);
              if (i !== hoverRef.current) setHover(i);
            }}
            onPointerLeave={() => setHover(-1)}
          />
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full text-left text-xs">
              <caption className="px-3 pt-2 text-left text-xs font-semibold uppercase tracking-wider text-fg-subtle">Top nodes by {kindLabel.toLowerCase()}</caption>
              <thead>
                <tr className="border-b border-border text-fg-muted">
                  <th scope="col" className="px-3 py-1.5 font-medium">Rank</th>
                  <th scope="col" className="px-3 py-1.5 font-medium">Node</th>
                  <th scope="col" className="px-3 py-1.5 font-medium">Degree</th>
                  <th scope="col" className="px-3 py-1.5 text-right font-medium">{kindLabel}</th>
                </tr>
              </thead>
              <tbody>
                {order.slice(0, 8).map((i, rank) => (
                  <tr
                    key={i}
                    tabIndex={0}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(-1)}
                    onFocus={() => setHover(i)}
                    onBlur={() => setHover(-1)}
                    className={hover === i ? "bg-accent-soft" : "hover:bg-surface-2 focus-visible:bg-surface-2"}
                  >
                    <td className="px-3 py-1 tabular-nums text-fg-muted">{rank + 1}</td>
                    <td className="px-3 py-1 font-medium text-fg">{label(i)}</td>
                    <td className="px-3 py-1 tabular-nums text-fg-muted">{deg[i]}</td>
                    <td className="px-3 py-1 text-right font-mono tabular-nums text-fg">{fmt(vals[i], kind === "degree" ? 0 : 4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      }
      controls={
        <>
          <PlaybackControls
            running={running}
            startLabel="Animate algorithm"
            onToggle={() => {
              if (!running && (!progress.current || progress.current.done)) resetTo("start");
              setRunning((r) => !r);
            }}
            onStep={() => advance(1)}
            onReset={() => {
              setRunning(false);
              resetTo("start");
            }}
          />
          <SelectControl label="Graph" value={graphId} options={REFERENCE_GRAPHS.map((r) => ({ value: r.id, label: r.label }))} onChange={(v) => { showFinal(); setGraphId(v); }} />
          <SelectControl<CentralityKind> label="Centrality (node size)" value={kind} options={KINDS} onChange={(v) => { showFinal(); setKind(v); }} />
          {kind === "pagerank" && <RangeControl label="Damping d" value={damping} min={0.05} max={0.99} step={0.01} onChange={(d) => { showFinal(); setDamping(d); }} format={(v) => v.toFixed(2)} />}
          <p className="text-[11px] leading-snug text-fg-subtle">Start animates the algorithm itself: one BFS source (Brandes), one node, or one power-iteration step per tick. Hover nodes or table rows to highlight.</p>
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Nodes / edges", value: `${g.n} / ${g.edges.length}` },
            { label: "Density", value: fmt(density, 3) },
            { label: "Mean degree", value: fmt((2 * g.edges.length) / g.n, 2) },
            { label: "Progress", value: p ? (Number.isFinite(p.total) ? `${p.step}/${p.total}` : `${p.step} it.`) : "converged" },
            ...(p && !Number.isFinite(p.total) ? [{ label: "L1 residual", value: fmt(p.residual, 2) }] : []),
            { label: "Top node", value: `${label(order[0])} (${fmt(vals[order[0]], kind === "degree" ? 0 : 4)})` },
            { label: "Scale", value: unnormalised ? "unnormalised pairs" : kind === "eigenvector" ? "‖x‖₂ = 1" : kind === "pagerank" ? "Σ = 1" : kind === "degree" ? "edge count" : "Wasserman–Faust" },
          ]}
        />
      }
    />
  );
}

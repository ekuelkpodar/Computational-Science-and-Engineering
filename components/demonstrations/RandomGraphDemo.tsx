"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mulberry32 } from "@/lib/simulations/rng";
import { componentLabels, componentSizes, degreeHistogram, degrees, forceLayout, type Graph } from "@/lib/simulations/graph";
import { giantComponentSweep, giantComponentTheory, poissonPmf } from "@/lib/simulations/randomGraph";
import { DemoShell, LabCanvas, MetricsPanel, NumberControl, PlaybackControls, RangeControl, fmt, fmtInt, useAnimationLoop, useCanvas, useLatest, useThrottledState } from "./lab-kit";
import { Axes, dots, drawNetwork, legend, networkTransform, polyline, splitRect } from "./plot";

interface Params {
  n: number;
  k: number;
  seed: number;
}
const K_MAX = 5;

/**
 * One uniform U_ij per node pair: the graph at edge probability p is {ij : U_ij < p}. Each
 * snapshot is an exact G(n, p) sample, and increasing p only adds edges (a monotone coupling),
 * so the emergence of the giant component can be watched continuously.
 */
function pairUniforms(n: number, seed: number): Float32Array {
  const rng = mulberry32(seed);
  const u = new Float32Array((n * (n - 1)) / 2);
  for (let i = 0; i < u.length; i++) u[i] = rng();
  return u;
}
function graphAt(n: number, u: Float32Array, p: number): Graph {
  const edges: [number, number][] = [];
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (u[k++] < p) edges.push([i, j]);
  return { n, edges };
}

export default function RandomGraphDemo() {
  const [params, setParams] = useState<Params>({ n: 150, k: 0.8, seed: 3 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const uniforms = useRef<{ n: number; seed: number; u: Float32Array } | null>(null);
  const layout = useRef<{ x: Float64Array; y: Float64Array } | null>(null);
  const graph = useRef<Graph | null>(null);
  const sweep = useMemo(() => giantComponentSweep(2000, K_MAX, 50, params.seed + 101), [params.seed]);
  const sweepRef = useLatest(sweep);

  const stats = (g: Graph) => {
    const sizes = componentSizes(g);
    const deg = degrees(g);
    return { edges: g.edges.length, giant: sizes[0] / g.n, comps: sizes.length, meanK: deg.reduce((a, b) => a + b, 0) / g.n, second: (sizes[1] ?? 0) / g.n };
  };
  const [m, publish] = useThrottledState({ edges: 0, giant: 0, comps: 0, meanK: 0, second: 0 });

  const ensure = useCallback((relax = 40) => {
    const p = paramsRef.current;
    if (!uniforms.current || uniforms.current.n !== p.n || uniforms.current.seed !== p.seed) {
      uniforms.current = { n: p.n, seed: p.seed, u: pairUniforms(p.n, p.seed) };
      layout.current = null;
    }
    const g = graphAt(p.n, uniforms.current.u, p.k / (p.n - 1));
    graph.current = g;
    layout.current = layout.current ? forceLayout(g, p.seed, relax, layout.current) : forceLayout(g, p.seed, 200);
    return g;
  }, []);

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const g = graph.current ?? ensure();
    const pos = layout.current!;
    const p = paramsRef.current;
    const wide = w >= 560;
    const [netArea, side] = wide ? splitRect({ x: 0, y: 0, w, h }, [1.25, 1], "h", 12) : splitRect({ x: 0, y: 0, w, h }, [1.1, 1.4], "v", 10);
    const [sArea, dArea] = splitRect(side, [1, 1], "v", 10);
    const labels = componentLabels(g);
    const giant = componentSizes(g)[0] / g.n;
    const t = networkTransform(netArea, 12);
    drawNetwork(ctx, t, g.edges, pos, c, (i) => (labels[i] === 0 && giant > 0.02 ? { r: 3.5, fill: c.accent } : { r: 2.5, fill: c.fgSubtle, alpha: 0.7 }), g.n, 0.5, (a) => (labels[a] === 0 ? c.accent : null));
    ctx.fillStyle = c.fgMuted;
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(`G(n = ${g.n}, p = ${fmt(p.k / (g.n - 1), 4)}) — largest component highlighted`, netArea.x + 2, netArea.y + 2);

    const sw = sweepRef.current;
    const as = new Axes(sArea, { x: [0, K_MAX], y: [0, 1], title: "Giant component fraction S", xLabel: "mean degree ⟨k⟩", yTicks: 2 });
    as.draw(ctx, c);
    const ks = Array.from({ length: 200 }, (_, i) => (K_MAX * i) / 199);
    polyline(ctx, as, ks, ks.map(giantComponentTheory), c.violet, 1.5, [4, 3]);
    dots(ctx, as, sw.map((q) => q.meanDegree), sw.map((q) => q.giant), c.teal, 2.5);
    polyline(ctx, as, [1, 1], [0, 1], c.fgSubtle, 1, [2, 3]);
    dots(ctx, as, [p.k], [giant], c.accent, 4.5);
    legend(ctx, as, c, [
      { label: "theory S = 1 − e^(−⟨k⟩S)", color: c.violet, dash: true },
      { label: "simulated, n = 2000", color: c.teal, dot: true },
      { label: "drawn graph", color: c.accent, dot: true },
    ], "tl");

    const hist = degreeHistogram(degrees(g));
    const kMax = Math.max(8, hist.length + 1);
    const yMax = Math.max(...hist.map((x) => x / g.n), poissonPmf(Math.floor(p.k), p.k), 0.05) * 1.15;
    const ad = new Axes(dArea, { x: [-0.5, kMax], y: [0, yMax], title: "Degree distribution", xLabel: "degree k", yTicks: 2 });
    ad.draw(ctx, c);
    ctx.save();
    ad.clip(ctx);
    ctx.fillStyle = c.accent;
    ctx.globalAlpha = 0.55;
    const bw = Math.max(2, (ad.sx(1) - ad.sx(0)) * 0.7);
    hist.forEach((cnt, k) => {
      const y = ad.sy(cnt / g.n);
      ctx.fillRect(ad.sx(k) - bw / 2, y, bw, ad.sy(0) - y);
    });
    ctx.restore();
    const kk = Array.from({ length: kMax + 1 }, (_, k) => k);
    dots(ctx, ad, kk, kk.map((k) => poissonPmf(k, p.k)), c.violet, 3);
    legend(ctx, ad, c, [
      { label: "empirical", color: c.accent },
      { label: `Poisson(${p.k.toFixed(2)})`, color: c.violet, dot: true },
    ]);
  });

  useEffect(() => {
    const g = ensure();
    publish(stats(g), true);
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial render only
  }, []);
  useEffect(() => redraw(), [sweep, redraw]);

  const refresh = (relax?: number) => {
    const g = ensure(relax);
    redraw();
    publish(stats(g));
  };

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    paramsRef.current = next;
    refresh();
  };

  useAnimationLoop(
    running,
    ({ reduced }) => {
      const p = paramsRef.current;
      const k = Math.min(K_MAX, p.k + (reduced ? 0.25 : 0.01));
      const next = { ...p, k: Number(k.toFixed(3)) };
      paramsRef.current = next;
      setParams(next);
      refresh(reduced ? 60 : 8);
      return k < K_MAX;
    },
    () => setRunning(false),
  );

  const theory = giantComponentTheory(params.k);
  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[3/4] sm:aspect-[16/10]"
          label={`Erdős–Rényi random graph with ${params.n} nodes and mean degree ${params.k.toFixed(2)}; the largest component (${(m.giant * 100).toFixed(1)} percent of nodes) is highlighted. Side panels: giant component fraction versus mean degree with the theoretical curve, and the degree histogram versus a Poisson distribution.`}
        />
      }
      controls={
        <>
          <PlaybackControls
            running={running}
            startLabel="Grow ⟨k⟩"
            onToggle={() => {
              if (!running && params.k >= K_MAX) update({ k: 0 });
              setRunning((r) => !r);
            }}
            onStep={() => update({ k: Math.min(K_MAX, Number((params.k + 0.1).toFixed(3))) })}
            onReset={() => {
              setRunning(false);
              update({ k: 0 });
            }}
          />
          <RangeControl label="Mean degree ⟨k⟩ = p(n − 1)" value={params.k} min={0} max={K_MAX} step={0.01} onChange={(k) => update({ k })} format={(v) => v.toFixed(2)} hint="Giant component emerges at ⟨k⟩ = 1" />
          <RangeControl label="Nodes n (drawn graph)" value={params.n} min={30} max={300} step={10} onChange={(n) => update({ n })} />
          <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => update({ seed })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Edges", value: fmtInt(m.edges) },
            { label: "Empirical ⟨k⟩", value: fmt(m.meanK, 3) },
            { label: "Largest component S", value: fmt(m.giant, 3) },
            { label: "Theory S (n → ∞)", value: fmt(theory, 3) },
            { label: "2nd largest / n", value: fmt(m.second, 3), hint: "Peaks near the critical point" },
            { label: "Components", value: fmtInt(m.comps) },
          ]}
        />
      }
    />
  );
}

"use client";

import { useCallback, useRef, useState } from "react";
import { baTheoryPmf, createBA, growBA, logBinnedDistribution, powerLawMLE, type BAState } from "@/lib/simulations/preferentialAttachment";
import { linearFit } from "@/lib/simulations/graph";
import { DemoShell, LabCanvas, MetricsPanel, NumberControl, PlaybackControls, RangeControl, SelectControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, dots, drawNetwork, legend, networkTransform, polyline, responsiveSplit, rgb, sequential } from "./plot";

interface Params {
  m: number;
  target: number;
  seed: number;
  speed: number;
}
const VIEW = 400;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Phyllotaxis placement by arrival order: oldest nodes in the centre, newest on the rim. */
function spiral(n: number) {
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const r = 0.5 * Math.sqrt((i + 0.5) / n);
    x[i] = 0.5 + r * Math.cos(i * GOLDEN);
    y[i] = 0.5 + r * Math.sin(i * GOLDEN);
  }
  return { x, y };
}
const SPIRAL = spiral(VIEW);

function summarise(s: BAState) {
  const deg = s.degree;
  let max = 0;
  let sum = 0;
  for (const d of deg) {
    sum += d;
    if (d > max) max = d;
  }
  const bins = logBinnedDistribution(deg);
  const tail = bins.filter((b) => b.k >= 2 * s.m);
  const fit = tail.length >= 3 ? linearFit(tail.map((b) => Math.log10(b.k)), tail.map((b) => Math.log10(b.p))) : null;
  return { n: s.n, edges: s.edges.length, mean: sum / s.n, max, slope: fit?.slope ?? NaN, intercept: fit?.intercept ?? NaN, gamma: s.n > 200 ? powerLawMLE(deg, 2 * s.m) : NaN };
}

export default function PreferentialAttachmentDemo() {
  const [params, setParams] = useState<Params>({ m: 2, target: 10000, seed: 5, speed: 20 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<BAState | null>(null);
  const ensure = useCallback(() => (sim.current ??= createBA(paramsRef.current.m, paramsRef.current.seed)), []);
  const [m, publish] = useThrottledState(summarise(createBA(params.m, params.seed)));

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const s = ensure();
    const p = paramsRef.current;
    const [left, right] = responsiveSplit(w, h, [1, 1.1]);
    const nView = Math.min(VIEW, s.n);
    const t = networkTransform(left, 14);
    const maxDeg = Math.max(...s.degree.slice(0, nView));
    const view = spiral(Math.max(nView, 1));
    drawNetwork(
      ctx, t, s.edges.length > 4 * VIEW * p.m ? s.edges.slice(0, VIEW * p.m + 10) : s.edges, nView === VIEW ? SPIRAL : view, c,
      (i) => {
        const f = s.degree[i] / maxDeg;
        return { r: 1.5 + 9 * Math.sqrt(f), fill: rgb(sequential(0.2 + 0.8 * f)) };
      },
      nView, 0.25,
    );
    ctx.fillStyle = c.fgMuted;
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(`First ${nView} nodes, placed by arrival order (oldest at centre)`, left.x + 2, left.y + 2);

    const deg = s.degree;
    const bins = logBinnedDistribution(deg);
    const kMax = Math.max(100, ...bins.map((b) => b.k * 2));
    const ax = new Axes(right, { x: [1, kMax], y: [1e-7, 1], logX: true, logY: true, title: "Degree distribution P(k)", xLabel: "degree k" });
    ax.draw(ctx, c);
    const ks = Array.from({ length: 60 }, (_, i) => p.m * (kMax / p.m) ** (i / 59));
    polyline(ctx, ax, ks, ks.map((k) => baTheoryPmf(k, p.m)), c.violet, 1.5, [4, 3]);
    const sm = summarise(s);
    if (Number.isFinite(sm.slope)) polyline(ctx, ax, [2 * p.m, kMax], [2 * p.m, kMax].map((k) => 10 ** (sm.intercept + sm.slope * Math.log10(k))), c.teal, 1.5);
    dots(ctx, ax, bins.map((b) => b.k), bins.map((b) => b.p), c.accent, 3.5);
    legend(ctx, ax, c, [
      { label: "simulated (log-binned)", color: c.accent, dot: true },
      { label: `fit, slope ${Number.isFinite(sm.slope) ? sm.slope.toFixed(2) : "—"}`, color: c.teal },
      { label: "BA theory ∝ k⁻³", color: c.violet, dash: true },
    ]);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      sim.current = createBA(p.m, p.seed);
      redraw();
      publish(summarise(sim.current), true);
    },
    [redraw, publish],
  );

  const grow = (count: number) => {
    const s = ensure();
    const n = Math.min(count, paramsRef.current.target - s.n);
    if (n > 0) growBA(s, n);
    redraw();
    publish(summarise(s));
    return s.n < paramsRef.current.target;
  };

  useAnimationLoop(running, ({ reduced }) => grow(reduced ? params.speed * 25 : params.speed), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("speed" in patch || "target" in patch) paramsRef.current = next;
    else reset(next);
  };

  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[3/4] sm:aspect-[16/9]"
          label={`Barabási–Albert network with m = ${params.m}, currently ${m.n} nodes. Left: the oldest nodes, sized by degree; right: log-log degree distribution with fitted slope ${Number.isFinite(m.slope) ? m.slope.toFixed(2) : "not yet available"} compared with the k to the minus 3 prediction.`}
        />
      }
      controls={
        <>
          <PlaybackControls
            running={running}
            startLabel="Grow"
            onToggle={() => {
              if (!running && ensure().n >= params.target) reset(params);
              setRunning((r) => !r);
            }}
            onStep={() => grow(params.speed)}
            onReset={() => {
              setRunning(false);
              reset(params);
            }}
          />
          <RangeControl label="Edges per new node m" value={params.m} min={1} max={6} onChange={(m) => update({ m })} />
          <SelectControl label="Target size n" value={String(params.target)} options={[1000, 5000, 10000, 20000, 50000].map((v) => ({ value: String(v), label: fmtInt(v) }))} onChange={(v) => update({ target: Number(v) })} />
          <RangeControl label="Nodes added per frame" value={params.speed} min={1} max={500} onChange={(speed) => update({ speed })} />
          <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => update({ seed })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Nodes n", value: fmtInt(m.n) },
            { label: "Edges", value: fmtInt(m.edges) },
            { label: "Mean degree", value: fmt(m.mean, 3), hint: "→ 2m" },
            { label: "Max degree", value: fmtInt(m.max), hint: "Grows like m√n" },
            { label: "Max / mean", value: fmt(m.max / m.mean, 1) },
            { label: "Log-binned slope", value: Number.isFinite(m.slope) ? fmt(m.slope, 2) : "—", hint: "Theory −3" },
            { label: "MLE exponent γ", value: Number.isFinite(m.gamma) ? fmt(m.gamma, 2) : "—", hint: "k ≥ 2m; theory 3" },
          ]}
        />
      }
    />
  );
}

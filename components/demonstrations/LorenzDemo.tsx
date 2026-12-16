"use client";

import { useCallback, useRef, useState } from "react";
import { distance3, finiteTimeLyapunov, lorenzDerivative, lorenzEquilibria, type LorenzParams } from "@/lib/simulations/lorenz";
import { rk4Step } from "@/lib/simulations/ode";
import { linearFit } from "@/lib/simulations/graph";
import { DemoShell, LabCanvas, MetricsPanel, PlaybackControls, RangeControl, SelectControl, fmt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, legend, polyline, splitRect } from "./plot";

type Projection = "xz" | "xy" | "yz";
interface Params extends LorenzParams {
  h: number;
  projection: Projection;
  logDelta0: number;
  speed: number;
}
const TRAIL = 5000;
const AXIS: Record<Projection, [number, number]> = { xz: [0, 2], xy: [0, 1], yz: [1, 2] };
const NAMES = ["x", "y", "z"];

interface Sim {
  a: number[];
  b: number[];
  t: number;
  trailA: number[][];
  trailB: number[][];
  sep: { t: number; d: number }[];
  bounds: [number, number][];
}

function initSim(p: Params): Sim {
  const a = [1, 1, 20];
  const b = [1 + 10 ** p.logDelta0, 1, 20];
  return { a, b, t: 0, trailA: [a], trailB: [b], sep: [{ t: 0, d: distance3(a, b) }], bounds: [[-20, 20], [-25, 25], [0, 50]] };
}

export default function LorenzDemo() {
  const [params, setParams] = useState<Params>({ sigma: 10, rho: 28, beta: 8 / 3, h: 0.01, projection: "xz", logDelta0: -6, speed: 4 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<Sim | null>(null);
  const [m, publish] = useThrottledState({ t: 0, d: 10 ** params.logDelta0, lambda: NaN, a: [1, 1, 20] });

  const ensure = useCallback(() => (sim.current ??= initSim(paramsRef.current)), []);

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const s = ensure();
    const p = paramsRef.current;
    const [top, bottom] = splitRect({ x: 0, y: 0, w, h }, [2.4, 1], "v", 10);
    const [i, j] = AXIS[p.projection];
    const ax = new Axes(top, { x: s.bounds[i], y: s.bounds[j], title: `Projection on the ${NAMES[i]}–${NAMES[j]} plane`, xLabel: NAMES[i] });
    ax.draw(ctx, c);
    const proj = (tr: number[][], k: number) => tr.map((v) => v[k]);
    polyline(ctx, ax, proj(s.trailB, i), proj(s.trailB, j), c.teal, 1);
    polyline(ctx, ax, proj(s.trailA, i), proj(s.trailA, j), c.accent, 1);
    ctx.save();
    ax.clip(ctx);
    for (const [pt, col] of [[s.a, c.accent], [s.b, c.teal]] as const) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(ax.sx(pt[i]), ax.sy(pt[j]), 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = c.fgSubtle;
    for (const e of lorenzEquilibria(p)) {
      const ex = ax.sx(e[i]);
      const ey = ax.sy(e[j]);
      ctx.beginPath();
      ctx.moveTo(ex - 4, ey - 4);
      ctx.lineTo(ex + 4, ey + 4);
      ctx.moveTo(ex - 4, ey + 4);
      ctx.lineTo(ex + 4, ey - 4);
      ctx.stroke();
    }
    ctx.restore();
    legend(ctx, ax, c, [
      { label: "trajectory A", color: c.accent },
      { label: "trajectory B (A + δ₀)", color: c.teal },
    ]);
    const tMax = Math.max(10, s.t);
    const as = new Axes(bottom, { x: [0, tMax], y: [Math.min(p.logDelta0 - 1, -8), 2], title: "log₁₀ separation |A − B|", xLabel: "time t", yTicks: 3 });
    as.draw(ctx, c);
    const stride = Math.max(1, Math.floor(s.sep.length / 600));
    const pts = s.sep.filter((_, k) => k % stride === 0);
    polyline(ctx, as, pts.map((q) => q.t), pts.map((q) => Math.log10(Math.max(q.d, 1e-16))), c.violet, 1.5);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      sim.current = initSim(p);
      redraw();
      publish({ t: 0, d: 10 ** p.logDelta0, lambda: NaN, a: sim.current.a }, true);
    },
    [redraw, publish],
  );

  const advance = (steps: number) => {
    const s = ensure();
    const p = paramsRef.current;
    const f = lorenzDerivative(p);
    for (let k = 0; k < steps; k++) {
      s.a = rk4Step(f, s.t, s.a, p.h);
      s.b = rk4Step(f, s.t, s.b, p.h);
      s.t += p.h;
      s.trailA.push(s.a);
      s.trailB.push(s.b);
      s.sep.push({ t: s.t, d: distance3(s.a, s.b) });
      for (let d = 0; d < 3; d++) {
        const v = Math.max(Math.abs(s.a[d]), Math.abs(s.b[d]));
        if (!Number.isFinite(v)) continue;
        if (s.a[d] < s.bounds[d][0]) s.bounds[d][0] = s.a[d] * 1.05;
        if (s.a[d] > s.bounds[d][1]) s.bounds[d][1] = s.a[d] * 1.05;
      }
    }
    if (s.trailA.length > TRAIL) {
      s.trailA.splice(0, s.trailA.length - TRAIL);
      s.trailB.splice(0, s.trailB.length - TRAIL);
    }
    if (s.sep.length > 20000) s.sep = s.sep.filter((_, k) => k % 2 === 0);
    // Finite-time Lyapunov: fit ln δ(t) over the unsaturated growth phase (δ < 1, t > 1).
    const grow = s.sep.filter((q) => q.t > 1 && q.d < 1 && q.d > 0);
    const fit = grow.length > 20 ? linearFit(grow.map((q) => q.t), grow.map((q) => Math.log(q.d))).slope : finiteTimeLyapunov(s.sep[0].d, s.sep[s.sep.length - 1].d, s.t);
    redraw();
    publish({ t: s.t, d: s.sep[s.sep.length - 1].d, lambda: fit, a: s.a });
    const finite = s.a.every(Number.isFinite);
    return finite && s.t < 1000;
  };

  useAnimationLoop(running, ({ reduced }) => advance(reduced ? params.speed * 15 : params.speed), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("projection" in patch || "speed" in patch || "h" in patch) {
      paramsRef.current = next;
      redraw();
    } else reset(next);
  };

  const unstable = !m.a.every(Number.isFinite);
  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[4/5] sm:aspect-[4/3]"
          label={`Lorenz system with sigma ${params.sigma}, rho ${params.rho}, beta ${params.beta.toFixed(3)}, integrated by RK4. Top: two trajectories projected on the ${params.projection} plane; bottom: base-10 logarithm of their separation over time. Time ${m.t.toFixed(1)}, separation ${fmt(m.d)}.`}
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(10)} onReset={() => { setRunning(false); reset(params); }} />
          <RangeControl label="σ (Prandtl)" value={params.sigma} min={0.5} max={30} step={0.1} onChange={(sigma) => update({ sigma })} format={(v) => v.toFixed(1)} />
          <RangeControl label="ρ (Rayleigh)" value={params.rho} min={0.5} max={100} step={0.1} onChange={(rho) => update({ rho })} format={(v) => v.toFixed(1)} hint="Chaos for ρ ≳ 24.74 (σ = 10, β = 8/3)" />
          <RangeControl label="β" value={params.beta} min={0.1} max={6} step={0.01} onChange={(beta) => update({ beta })} format={(v) => v.toFixed(3)} />
          <RangeControl label="RK4 time step h" value={params.h} min={0.001} max={0.03} step={0.001} onChange={(h) => update({ h })} format={(v) => v.toFixed(3)} />
          <RangeControl label="Initial offset δ₀" value={params.logDelta0} min={-12} max={-1} step={1} onChange={(logDelta0) => update({ logDelta0 })} format={(v) => `1e${v}`} />
          <RangeControl label="Steps per frame" value={params.speed} min={1} max={30} onChange={(speed) => update({ speed })} />
          <SelectControl<Projection> label="Projection" value={params.projection} options={[{ value: "xz", label: "x–z (butterfly)" }, { value: "xy", label: "x–y" }, { value: "yz", label: "y–z" }]} onChange={(projection) => update({ projection })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Time t", value: fmt(m.t, 2) },
            { label: "State A (x, y, z)", value: unstable ? "diverged" : m.a.map((v) => v.toFixed(2)).join(", "), tone: unstable ? "bad" : "default" },
            { label: "Separation |A − B|", value: fmt(m.d, 4) },
            { label: "Growth factor", value: fmt(m.d / 10 ** params.logDelta0, 2) },
            { label: "Finite-time λ estimate", value: Number.isFinite(m.lambda) ? fmt(m.lambda, 3) : "—", hint: "≈ 0.906 for the classic parameters" },
          ]}
        />
      }
    />
  );
}

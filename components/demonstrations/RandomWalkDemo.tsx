"use client";

import { useCallback, useRef, useState } from "react";
import {
  createWalkEnsemble, ensembleStats, positionHistogram, predictedMean1D, predictedMSD1D, predictedMSD2D,
  predictedVariance1D, stepEnsemble, walkNormalApprox, walkPositionPmf, type WalkEnsemble,
} from "@/lib/simulations/randomWalk";
import { CheckboxControl, DemoShell, LabCanvas, MetricsPanel, NumberControl, PlaybackControls, RangeControl, SelectControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, dots, legend, polyline, responsiveSplit } from "./plot";

interface Params {
  p: number;
  walkers: number;
  dim: 1 | 2;
  seed: number;
  speed: number;
  paths: boolean;
}
const MAX_STEPS = 1000;

function snapshot(e: WalkEnsemble | null, p: Params) {
  const t = e?.t ?? 0;
  const st = e ? ensembleStats(e) : { mean: 0, msd: 0, variance: 0 };
  return {
    t,
    frac: e && e.totalSteps ? e.plusSteps / e.totalSteps : NaN,
    mean: st.mean,
    meanPred: p.dim === 1 ? predictedMean1D(t, p.p) : (t * (2 * p.p - 1)) / 2,
    msd: st.msd,
    msdPred: p.dim === 1 ? predictedMSD1D(t, p.p) : predictedMSD2D(t, p.p),
    variance: st.variance,
    varPred: p.dim === 1 ? predictedVariance1D(t, p.p) : NaN,
  };
}

export default function RandomWalkDemo() {
  const [params, setParams] = useState<Params>({ p: 0.5, walkers: 1000, dim: 1, seed: 1, speed: 2, paths: true });
  const [running, setRunning] = useState(false);
  const sim = useRef<WalkEnsemble | null>(null);
  /** Trajectories of the first few walkers (for the path overlay). */
  const tracks = useRef<number[][]>([]);
  const [m, publish] = useThrottledState(snapshot(null, params));
  const paramsRef = useRef(params);

  const ensure = useCallback(() => {
    if (!sim.current) {
      const p = paramsRef.current;
      sim.current = createWalkEnsemble(p.walkers, p.dim, p.p, p.seed);
      tracks.current = Array.from({ length: Math.min(8, p.walkers) }, () => [0]);
    }
    return sim.current;
  }, []);

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const e = ensure();
    const p = paramsRef.current;
    const [left, right] = responsiveSplit(w, h, [3, 2]);
    const t = e.t;
    if (p.dim === 1) {
      const { min, counts } = positionHistogram(e.x);
      const span = Math.max(10, Math.ceil(3.5 * Math.sqrt(Math.max(1, predictedVariance1D(t, p.p)))) + Math.abs(predictedMean1D(t, p.p)));
      const lo = Math.min(-span, min - 1);
      const hi = Math.max(span, min + counts.length);
      const maxP = Math.max(walkPositionPmf(t, t % 2 === 0 ? 0 : 1, 0.5), ...counts.map((k) => k / e.walkers), 0.02);
      const ax = new Axes(left, { x: [lo, hi], y: [0, maxP * 1.15], xLabel: "position x", title: `Positions after t = ${t}`, yLabel: "probability" });
      ax.draw(ctx, c);
      ctx.save();
      ax.clip(ctx);
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = 0.55;
      const bw = Math.max(1, Math.abs(ax.sx(2) - ax.sx(0)) * 0.8);
      counts.forEach((k, i) => {
        if (!k) return;
        const x = ax.sx(min + i);
        const y = ax.sy(k / e.walkers);
        ctx.fillRect(x - bw / 2, y, bw, ax.sy(0) - y);
      });
      ctx.restore();
      if (t > 0) {
        const xs: number[] = [];
        const bin: number[] = [];
        const nrm: number[] = [];
        const step = Math.max(1, Math.round((hi - lo) / 160));
        for (let x = lo; x <= hi; x++) {
          if ((x + t) % 2 !== 0) continue;
          if (((x - lo) / 2) % step !== 0 && t > 60) continue;
          xs.push(x);
          bin.push(walkPositionPmf(t, x, p.p));
          nrm.push(walkNormalApprox(t, x, p.p));
        }
        polyline(ctx, ax, xs, nrm, c.violet, 1.5, [4, 3]);
        if (xs.length < 120) dots(ctx, ax, xs, bin, c.teal, 2.5);
        legend(ctx, ax, c, [
          { label: "simulated", color: c.accent },
          { label: "binomial (exact)", color: c.teal, dot: true },
          { label: "normal approx.", color: c.violet, dash: true },
        ]);
      }
    } else {
      const R = Math.max(10, 2.5 * Math.sqrt(Math.max(1, e.history[e.history.length - 1].msd)) + Math.abs(((2 * p.p - 1) * t) / 2));
      const side = Math.min(left.w, left.h);
      const sq = { x: left.x + (left.w - side) / 2, y: left.y, w: side, h: side };
      const ax = new Axes(sq, { x: [-R, R], y: [-R, R], title: `Walkers at t = ${t}`, xLabel: "x" }, { l: 40, r: 8, t: 18, b: 30 });
      ax.draw(ctx, c);
      ctx.save();
      ax.clip(ctx);
      ctx.fillStyle = c.accent;
      ctx.globalAlpha = Math.max(0.15, Math.min(0.8, 200 / e.walkers));
      for (let i = 0; i < e.walkers; i++) ctx.fillRect(ax.sx(e.x[i]) - 1.5, ax.sy(e.y[i]) - 1.5, 3, 3);
      ctx.globalAlpha = 1;
      // RMS radius circle √MSD around the drifted centre
      const st = ensembleStats(e);
      const cx = ((2 * p.p - 1) * t) / 2;
      ctx.strokeStyle = c.violet;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      const rr = Math.sqrt(Math.max(0, st.msd - 2 * cx * cx));
      ctx.ellipse(ax.sx(cx), ax.sy(cx), Math.abs(ax.sx(rr) - ax.sx(0)), Math.abs(ax.sy(rr) - ax.sy(0)), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (p.paths && p.dim === 1 && tracks.current.length && t > 0) {
      // small inset: sample paths x(t)
      const ins = { x: left.x + left.w * 0.06, y: left.y + left.h * 0.62, w: left.w * 0.36, h: left.h * 0.3 };
      const lim = Math.max(5, ...tracks.current.flatMap((tr) => [Math.max(...tr), -Math.min(...tr)]));
      const ax = new Axes(ins, { x: [0, Math.max(10, t)], y: [-lim, lim], xTicks: 2, yTicks: 2, title: "sample paths" }, { l: 30, r: 4, t: 14, b: 16 });
      ctx.fillStyle = c.surface;
      ctx.globalAlpha = 0.9;
      ctx.fillRect(ins.x, ins.y, ins.w, ins.h);
      ctx.globalAlpha = 1;
      ax.draw(ctx, c, { grid: false });
      const colors = [c.accent, c.teal, c.violet, c.fgSubtle];
      tracks.current.forEach((tr, i) => polyline(ctx, ax, tr.map((_, k) => k), tr, colors[i % colors.length], 1));
    }
    // MSD vs t
    const hist = e.history;
    const tMax = Math.max(20, t);
    const pred = (tt: number) => (p.dim === 1 ? predictedMSD1D(tt, p.p) : predictedMSD2D(tt, p.p));
    const yMax = Math.max(pred(tMax), ...hist.map((hh) => hh.msd)) * 1.1 || 1;
    const ax2 = new Axes(right, { x: [0, tMax], y: [0, yMax], xLabel: "time t", title: "Mean-squared displacement" });
    ax2.draw(ctx, c);
    const ts = Array.from({ length: 50 }, (_, i) => (tMax * i) / 49);
    polyline(ctx, ax2, ts, ts.map(pred), c.violet, 1.5, [4, 3]);
    const stride = Math.max(1, Math.floor(hist.length / 400));
    const hs = hist.filter((_, i) => i % stride === 0 || i === hist.length - 1);
    polyline(ctx, ax2, hs.map((hh) => hh.t), hs.map((hh) => hh.msd), c.accent, 2);
    legend(ctx, ax2, c, [
      { label: "⟨r²⟩ simulated", color: c.accent },
      { label: "theory", color: c.violet, dash: true },
    ], "tl");
  });

  const reset = useCallback(
    (next: Params) => {
      paramsRef.current = next;
      sim.current = null;
      ensure();
      redraw();
      publish(snapshot(sim.current, next), true);
    },
    [ensure, redraw, publish],
  );
  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("speed" in patch || "paths" in patch) {
      paramsRef.current = next;
      redraw();
    } else reset(next);
  };

  const advance = (steps: number) => {
    const e = ensure();
    const n = Math.min(steps, MAX_STEPS - e.t);
    for (let s = 0; s < n; s++) {
      stepEnsemble(e, 1);
      tracks.current.forEach((tr, i) => tr.push(e.x[i]));
    }
    redraw();
    publish(snapshot(e, paramsRef.current));
    return e.t < MAX_STEPS;
  };

  const reduced = useAnimationLoop(running, ({ reduced: r }) => advance(r ? params.speed * 15 : params.speed), () => setRunning(false));

  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[4/5] sm:aspect-[16/9]"
          label={`Random walk of ${params.walkers} walkers in ${params.dim}D with step probability ${params.p}. Left: ${params.dim === 1 ? "histogram of positions against the exact binomial distribution and normal approximation" : "scatter of walker positions with the root-mean-square radius"}; right: mean-squared displacement versus time against theory. Current time ${m.t}.`}
        />
      }
      controls={
        <>
          <PlaybackControls
            running={running}
            onToggle={() => {
              if (ensure().t >= MAX_STEPS) reset(params);
              setRunning((r) => !r);
            }}
            onStep={() => advance(reduced ? 25 : 1)}
            onReset={() => {
              setRunning(false);
              reset(params);
            }}
          />
          <RangeControl label="Step probability p" value={params.p} min={0} max={1} step={0.01} onChange={(p) => update({ p })} format={(v) => v.toFixed(2)} />
          <RangeControl label="Walkers" value={params.walkers} min={50} max={5000} step={50} onChange={(walkers) => update({ walkers })} />
          <SelectControl label="Lattice" value={String(params.dim) as "1" | "2"} options={[{ value: "1", label: "1D line" }, { value: "2", label: "2D square lattice" }]} onChange={(v) => update({ dim: v === "2" ? 2 : 1 })} />
          <RangeControl label="Steps per frame" value={params.speed} min={1} max={20} onChange={(speed) => update({ speed })} />
          {params.dim === 1 && <CheckboxControl label="Show sample paths" checked={params.paths} onChange={(paths) => update({ paths })} />}
          <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => update({ seed })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Time t", value: fmtInt(m.t) },
            { label: "Fraction of + steps", value: Number.isNaN(m.frac) ? "—" : fmt(m.frac, 4), hint: `Expected p = ${params.p}` },
            { label: "Expected p", value: fmt(params.p, 4) },
            { label: params.dim === 1 ? "⟨x⟩ simulated" : "⟨x⟩ simulated", value: fmt(m.mean, 2) },
            { label: params.dim === 1 ? "n(2p − 1)" : "t(2p − 1)/2", value: fmt(m.meanPred, 2) },
            { label: "MSD simulated", value: fmt(m.msd, 2) },
            { label: "MSD theory", value: fmt(m.msdPred, 2) },
            ...(params.dim === 1 ? [{ label: "Var simulated", value: fmt(m.variance, 2) }, { label: "Var 4np(1−p)", value: fmt(m.varPred, 2) }] : []),
          ]}
        />
      }
    />
  );
}

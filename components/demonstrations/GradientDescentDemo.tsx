"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  TEST_FUNCTIONS, contourSegments, createOptimizerState, distanceToMinimum, getTestFunction, optimizerStep, sampleGrid,
  type OptimizerConfig, type OptimizerKind, type OptimizerState, type TestFunction,
} from "@/lib/simulations/gradientDescent";
import { CheckboxControl, DemoShell, LabCanvas, MetricsPanel, PlaybackControls, RangeControl, SelectControl, fmt, fmtInt, useAnimationLoop, useCanvas, useLatest, useThrottledState, type ThemeColors } from "./lab-kit";
import { Axes, legend, polyline, responsiveSplit, sequential } from "./plot";

const KINDS: { kind: OptimizerKind; label: string }[] = [
  { kind: "gd", label: "Vanilla GD" },
  { kind: "momentum", label: "Momentum" },
  { kind: "adam", label: "Adam" },
];
const GRID = 140;
const MAX_ITERS = 20000;

interface Params {
  fnId: string;
  lrScale: number; // log10 multiplier on the per-function default learning rates
  beta: number;
  speed: number;
  start: [number, number];
  enabled: Record<OptimizerKind, boolean>;
}
interface Runner {
  kind: OptimizerKind;
  state: OptimizerState;
  path: [number, number][];
  losses: number[];
}

const colorOf = (k: OptimizerKind, c: ThemeColors) => (k === "gd" ? c.accent : k === "momentum" ? c.teal : c.violet);

function makeRunners(p: Params): Runner[] {
  const fn = getTestFunction(p.fnId);
  return KINDS.map(({ kind }) => ({ kind, state: createOptimizerState(p.start), path: [p.start], losses: [fn.f(...p.start)] }));
}
function configFor(fn: TestFunction, kind: OptimizerKind, p: Params): OptimizerConfig {
  return { kind, lr: fn.lr[kind] * 10 ** p.lrScale, beta1: p.beta, beta2: 0.999, eps: 1e-8 };
}

function snapshotOf(rs: Runner[], fnId: string) {
  const fn = getTestFunction(fnId);
  return rs.map((r) => ({ kind: r.kind, it: r.state.t, f: r.losses[r.losses.length - 1], d: distanceToMinimum(fn, r.state.x, r.state.y), diverged: r.state.diverged }));
}

export default function GradientDescentDemo() {
  const [params, setParams] = useState<Params>({ fnId: "rosenbrock", lrScale: 0, beta: 0.9, speed: 10, start: getTestFunction("rosenbrock").start, enabled: { gd: true, momentum: true, adam: true } });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const runners = useRef<Runner[] | null>(null);
  const ensure = useCallback(() => (runners.current ??= makeRunners(paramsRef.current)), []);
  const axesRef = useRef<Axes | null>(null);
  const fn = getTestFunction(params.fnId);

  // Contours in grid-index coordinates (independent of canvas size), cached per function.
  const contours = useMemo(() => {
    const g = sampleGrid(fn, GRID, GRID);
    const logG = g.map((v) => Math.log10(v + 1e-3));
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of logG) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    const levels = Array.from({ length: 16 }, (_, i) => lo + ((hi - lo) * (i + 0.5)) / 16);
    return { logG, lo, hi, levels, segs: levels.map((L) => contourSegments(logG, GRID, GRID, L)) };
  }, [fn]);
  const contoursRef = useLatest(contours);

  // Only called from effects and event handlers (reads refs); the initial value is derived from state.
  const snap = () => snapshotOf(runners.current ?? makeRunners(paramsRef.current), paramsRef.current.fnId);
  const [m, publish] = useThrottledState(() => snapshotOf(makeRunners(params), params.fnId));

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const rs = ensure();
    const p = paramsRef.current;
    const f = getTestFunction(p.fnId);
    const ct = contoursRef.current;
    const [left, right] = responsiveSplit(w, h, [1.25, 1]);
    const side = Math.min(left.w, left.h);
    const sq = { x: left.x + (left.w - side) / 2, y: left.y, w: side, h: side };
    const ax = new Axes(sq, { x: f.domain.x, y: f.domain.y, title: f.label, xLabel: "x" }, { l: 34, r: 8, t: 18, b: 28 });
    axesRef.current = ax;
    // background shading (low alpha so the trajectory stays readable in both themes)
    const off = document.createElement("canvas");
    off.width = GRID;
    off.height = GRID;
    const octx = off.getContext("2d");
    if (octx) {
      const img = octx.createImageData(GRID, GRID);
      for (let j = 0; j < GRID; j++)
        for (let i = 0; i < GRID; i++) {
          const v = (ct.logG[j * GRID + i] - ct.lo) / (ct.hi - ct.lo || 1);
          const [r, g, b] = sequential(1 - v);
          const k = 4 * ((GRID - 1 - j) * GRID + i);
          img.data[k] = r;
          img.data[k + 1] = g;
          img.data[k + 2] = b;
          img.data[k + 3] = c.dark ? 70 : 55;
        }
      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, ax.area.x, ax.area.y, ax.area.w, ax.area.h);
      ctx.restore();
    }
    ax.draw(ctx, c, { grid: false });
    ctx.save();
    ax.clip(ctx);
    ctx.lineWidth = 0.8;
    const gx = (i: number) => ax.area.x + (i / (GRID - 1)) * ax.area.w;
    const gy = (j: number) => ax.area.y + ax.area.h - (j / (GRID - 1)) * ax.area.h;
    ct.segs.forEach((seg, li) => {
      ctx.strokeStyle = c.fgSubtle;
      ctx.globalAlpha = 0.35 + 0.4 * (1 - li / ct.segs.length);
      ctx.beginPath();
      for (let k = 0; k < seg.length; k += 4) {
        ctx.moveTo(gx(seg[k]), gy(seg[k + 1]));
        ctx.lineTo(gx(seg[k + 2]), gy(seg[k + 3]));
      }
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = c.fg;
    ctx.lineWidth = 2;
    for (const [mx, my] of f.minima) {
      const px = ax.sx(mx);
      const py = ax.sy(my);
      ctx.beginPath();
      ctx.moveTo(px - 5, py - 5);
      ctx.lineTo(px + 5, py + 5);
      ctx.moveTo(px - 5, py + 5);
      ctx.lineTo(px + 5, py - 5);
      ctx.stroke();
    }
    ctx.restore();
    for (const r of rs) {
      if (!p.enabled[r.kind]) continue;
      const stride = Math.max(1, Math.floor(r.path.length / 1500));
      const pts = r.path.filter((_, k) => k % stride === 0 || k === r.path.length - 1);
      polyline(ctx, ax, pts.map((q) => q[0]), pts.map((q) => q[1]), colorOf(r.kind, c), 1.8);
      const last = r.path[r.path.length - 1];
      ctx.save();
      ax.clip(ctx);
      ctx.fillStyle = colorOf(r.kind, c);
      ctx.beginPath();
      ctx.arc(ax.sx(last[0]), ax.sy(last[1]), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = c.fg;
    ctx.beginPath();
    ctx.arc(ax.sx(p.start[0]), ax.sy(p.start[1]), 3.5, 0, Math.PI * 2);
    ctx.fill();

    // loss curves
    const itMax = Math.max(50, ...rs.map((r) => r.losses.length - 1));
    const finite = rs.filter((r) => p.enabled[r.kind]).flatMap((r) => r.losses.filter((v) => Number.isFinite(v) && v > 0));
    const yHi = Math.max(10, ...finite.map((v) => Math.min(v, 1e8))) * 2;
    const yLo = Math.max(1e-12, Math.min(1e-2, ...finite) / 2);
    const al = new Axes(right, { x: [0, itMax], y: [yLo, yHi], logY: true, title: "Loss f(xₖ)", xLabel: "iteration k" });
    al.draw(ctx, c);
    for (const r of rs) {
      if (!p.enabled[r.kind]) continue;
      const stride = Math.max(1, Math.floor(r.losses.length / 800));
      const xs: number[] = [];
      const ys: number[] = [];
      for (let k = 0; k < r.losses.length; k += stride) {
        xs.push(k);
        ys.push(Math.max(r.losses[k], 1e-300));
      }
      polyline(ctx, al, xs, ys, colorOf(r.kind, c), 1.6);
    }
    legend(ctx, al, c, KINDS.filter((k) => p.enabled[k.kind]).map((k) => ({ label: k.label, color: colorOf(k.kind, c) })));
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      runners.current = makeRunners(p);
      redraw();
      publish(snapshotOf(runners.current, p.fnId), true);
    },
    [redraw, publish],
  );

  const advance = (iters: number) => {
    const rs = ensure();
    const p = paramsRef.current;
    const f = getTestFunction(p.fnId);
    let active = false;
    for (const r of rs) {
      if (!p.enabled[r.kind]) continue;
      const cfg = configFor(f, r.kind, p);
      for (let k = 0; k < iters && !r.state.diverged && r.state.t < MAX_ITERS; k++) {
        optimizerStep(f, cfg, r.state);
        r.path.push([r.state.x, r.state.y]);
        r.losses.push(f.f(r.state.x, r.state.y));
      }
      if (!r.state.diverged && r.state.t < MAX_ITERS) active = true;
    }
    redraw();
    publish(snap());
    return active;
  };

  useAnimationLoop(running, ({ reduced }) => advance(reduced ? params.speed * 20 : params.speed), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    let next = { ...params, ...patch };
    if (patch.fnId) next = { ...next, start: getTestFunction(patch.fnId).start };
    setParams(next);
    if ("speed" in patch) paramsRef.current = next;
    else if ("fnId" in patch) {
      paramsRef.current = next;
      runners.current = makeRunners(next);
    } else reset(next);
  };
  // Redraw once the contour cache for a newly selected function is ready.
  useEffect(() => {
    redraw();
    publish(snap(), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contours]);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ax = axesRef.current;
    if (!ax) return;
    const b = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - b.left;
    const py = e.clientY - b.top;
    if (px < ax.area.x || px > ax.area.x + ax.area.w || py < ax.area.y || py > ax.area.y + ax.area.h) return;
    const [x, y] = ax.invert(px, py);
    setRunning(false);
    const next = { ...params, start: [Number(x.toFixed(3)), Number(y.toFixed(3))] as [number, number] };
    setParams(next);
    reset(next);
  };

  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[3/4] sm:aspect-[16/9]"
          onPointerDown={pick}
          label={`Contour plot of the ${fn.label} function with optimisation trajectories of ${KINDS.filter((k) => params.enabled[k.kind]).map((k) => k.label).join(", ")} starting from (${params.start[0]}, ${params.start[1]}), and their loss curves on a logarithmic scale. Click the contour plot to choose a new starting point.`}
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1)} onReset={() => { setRunning(false); reset(params); }} />
          <SelectControl label="Test function" value={params.fnId} options={TEST_FUNCTIONS.map((t) => ({ value: t.id, label: t.label }))} onChange={(fnId) => { setRunning(false); update({ fnId }); }} />
          <fieldset className="space-y-1.5">
            <legend className="mb-1 text-xs font-medium text-fg-muted">Optimisers</legend>
            {KINDS.map((k) => (
              <CheckboxControl key={k.kind} label={`${k.label} (η = ${fmt(fn.lr[k.kind] * 10 ** params.lrScale, 4)})`} checked={params.enabled[k.kind]} onChange={(v) => update({ enabled: { ...params.enabled, [k.kind]: v } })} />
            ))}
          </fieldset>
          <RangeControl label="Learning-rate multiplier" value={params.lrScale} min={-2} max={1} step={0.1} onChange={(lrScale) => update({ lrScale })} format={(v) => `×${fmt(10 ** v, 2)}`} hint="Multiplies each optimiser's tuned default η (log scale)" />
          <RangeControl label="Momentum β / Adam β₁" value={params.beta} min={0} max={0.99} step={0.01} onChange={(beta) => update({ beta })} format={(v) => v.toFixed(2)} />
          <RangeControl label="Iterations per frame" value={params.speed} min={1} max={100} onChange={(speed) => update({ speed })} />
          <p className="text-[11px] leading-snug text-fg-subtle">Start point ({params.start[0]}, {params.start[1]}) — click the contour plot to move it.</p>
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={m
            .filter((r) => params.enabled[r.kind])
            .flatMap((r) => {
              const name = KINDS.find((k) => k.kind === r.kind)!.label;
              return [
                { label: `${name}: iteration`, value: fmtInt(r.it) },
                { label: `${name}: f(x)`, value: r.diverged ? "diverged" : fmt(r.f, 4), tone: r.diverged ? ("bad" as const) : ("default" as const) },
                { label: `${name}: ‖x − x*‖`, value: r.diverged ? "—" : fmt(r.d, 4), tone: !r.diverged && r.d < 1e-3 ? ("good" as const) : ("default" as const) },
              ];
            })}
        />
      }
    />
  );
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ftcs1DStep, heatInitial1D, heatInitial2D, maxAbs, runHeat2D, stabilityLimit, totalHeat, type Heat2DRequest, type HeatBoundary } from "@/lib/simulations/heat";
import { createWorkerClient, type WorkerClient } from "@/lib/simulations/workerClient";
import { DemoShell, LabCanvas, MetricsPanel, Notice, PlaybackControls, RangeControl, SelectControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, diverging, drawField, legend, polyline, responsiveSplit, sequential } from "./plot";

type Init1D = "spike" | "step" | "sine" | "random";
type Init2D = "spot" | "two-spots" | "square" | "random";
interface Params {
  dim: 1 | 2;
  r: number;
  bc: HeatBoundary;
  init1: Init1D;
  init2: Init2D;
  n: number;
  speed: number;
}
interface Sim {
  u: Float64Array;
  u0: Float64Array;
  buf: Float64Array;
  nx: number;
  ny: number;
  step: number;
  heat0: number;
  max0: number;
  history: { step: number; heat: number; max: number }[];
}

function initSim(p: Params): Sim {
  const nx = p.n;
  const ny = p.dim === 1 ? 1 : p.n;
  const u0 = p.dim === 1 ? heatInitial1D(nx, p.init1, 3) : heatInitial2D(nx, ny, p.init2, 3);
  if (p.bc === "dirichlet") {
    // Dirichlet: hold boundary values at zero.
    if (p.dim === 1) {
      u0[0] = 0;
      u0[nx - 1] = 0;
    } else
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) u0[j * nx + i] = 0;
  }
  const heat0 = totalHeat(u0);
  return { u: Float64Array.from(u0), u0, buf: new Float64Array(u0.length), nx, ny, step: 0, heat0, max0: maxAbs(u0) || 1, history: [{ step: 0, heat: heat0, max: maxAbs(u0) }] };
}

export default function HeatDiffusionDemo() {
  const [params, setParams] = useState<Params>({ dim: 1, r: 0.4, bc: "insulated", init1: "step", init2: "two-spots", n: 100, speed: 5 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<Sim | null>(null);
  const ensure = useCallback(() => (sim.current ??= initSim(paramsRef.current)), []);
  const client = useRef<WorkerClient<Heat2DRequest & { id: number }, { id: number; u: Float64Array }> | null>(null);
  const busy = useRef(false);
  const version = useRef(0);
  const [m, publish] = useThrottledState(() => {
    const S = initSim(params);
    return { step: 0, heat: S.heat0, heat0: S.heat0, max: S.max0, max0: S.max0 };
  });

  useEffect(() => {
    client.current = createWorkerClient<Heat2DRequest & { id: number }, { id: number; u: Float64Array }>(
      () => new Worker(new URL("../../lib/simulations/workers/heat2d.worker.ts", import.meta.url), { type: "module" }),
      (req) => ({ id: req.id, u: runHeat2D(req) }),
    );
    return () => client.current?.dispose();
  }, []);

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const S = ensure();
    const p = paramsRef.current;
    const [left, right] = responsiveSplit(w, h, [1.5, 1]);
    const cur = maxAbs(S.u);
    let hasNeg = false;
    for (let k = 0; k < S.u.length; k++)
      if (S.u[k] < -1e-12 * S.max0) {
        hasNeg = true;
        break;
      }
    if (p.dim === 1) {
      const top = Math.max(S.max0, Number.isFinite(cur) ? cur : S.max0) * 1.1;
      const ax = new Axes(left, { x: [0, 1], y: [hasNeg ? -top : 0, top], title: `Temperature u(x) after ${fmtInt(S.step)} steps`, xLabel: "x / L" });
      ax.draw(ctx, c);
      const xs = Array.from({ length: S.nx }, (_, i) => i / (S.nx - 1));
      polyline(ctx, ax, xs, S.u0, c.fgSubtle, 1, [3, 3]);
      polyline(ctx, ax, xs, S.u, c.accent, 2);
      legend(ctx, ax, c, [
        { label: "u(x, t)", color: c.accent },
        { label: "u(x, 0)", color: c.fgSubtle, dash: true },
      ]);
    } else {
      const side = Math.min(left.w, left.h - 18);
      const rect = { x: left.x + (left.w - side) / 2, y: left.y + 18, w: side, h: side };
      const scale = hasNeg ? (Number.isFinite(cur) && cur > 0 ? cur : 1) : S.max0;
      drawField(ctx, rect, S.u, S.nx, S.ny, (v) => (hasNeg ? diverging(0.5 + 0.5 * (v / scale), c.dark) : sequential(Math.sqrt(Math.max(0, v) / scale))));
      ctx.strokeStyle = c.borderStrong;
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
      ctx.fillStyle = c.fgMuted;
      ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.fillText(`Temperature field after ${fmtInt(S.step)} steps${hasNeg ? " (diverging scale: unstable!)" : ""}`, left.x, left.y + 2);
    }
    const hs = S.history;
    const maxStep = Math.max(50, S.step);
    const ratios = hs.map((q) => q.heat / (S.heat0 || 1));
    const finite = ratios.filter(Number.isFinite);
    const lo = Math.min(0, ...finite);
    const hi = Math.max(1.2, ...finite.map((v) => Math.min(v, 5)));
    const ax2 = new Axes(right, { x: [0, maxStep], y: [lo, hi], title: "Total heat / initial", xLabel: "time step", yTicks: 3 });
    ax2.draw(ctx, c);
    polyline(ctx, ax2, hs.map((q) => q.step), ratios, c.teal, 2);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      version.current++;
      busy.current = false;
      sim.current = initSim(p);
      redraw();
      publish({ step: 0, heat: sim.current.heat0, heat0: sim.current.heat0, max: sim.current.max0, max0: sim.current.max0 }, true);
    },
    [redraw, publish],
  );

  const record = (S: Sim) => {
    const heat = totalHeat(S.u);
    const mx = maxAbs(S.u);
    S.history.push({ step: S.step, heat, max: mx });
    if (S.history.length > 3000) S.history = S.history.filter((_, k) => k % 2 === 0);
    redraw();
    publish({ step: S.step, heat, heat0: S.heat0, max: mx, max0: S.max0 });
    return Number.isFinite(mx) && mx < 1e30;
  };

  const advance = (steps: number): boolean => {
    const S = ensure();
    const p = paramsRef.current;
    if (p.dim === 1) {
      for (let k = 0; k < steps; k++) {
        ftcs1DStep(S.u, p.r, p.bc, S.buf);
        [S.u, S.buf] = [S.buf, S.u];
      }
      S.step += steps;
      return record(S);
    }
    if (busy.current || !client.current) return true;
    busy.current = true;
    const v = version.current;
    const u = S.u.slice();
    client.current
      .run({ id: v, u, nx: S.nx, ny: S.ny, r: p.r, bc: p.bc, steps }, [u.buffer])
      .then((res) => {
        if (v !== version.current || sim.current !== S) return;
        busy.current = false;
        S.u = res.u;
        S.step += steps;
        if (!record(S)) setRunning(false);
      })
      .catch(() => {
        busy.current = false;
      });
    return true;
  };

  useAnimationLoop(running, ({ reduced }) => advance(reduced ? params.speed * 10 : params.speed), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    let next = { ...params, ...patch };
    if ("dim" in patch) next = { ...next, n: next.dim === 1 ? 100 : 80, speed: next.dim === 1 ? 5 : 10 };
    setParams(next);
    if ("speed" in patch) paramsRef.current = next;
    else if ("r" in patch) {
      paramsRef.current = next; // r can change mid-run to show the onset of instability
      redraw();
    } else reset(next);
  };

  const limit = stabilityLimit(params.dim);
  const unstable = params.r > limit + 1e-12;
  const blown = !Number.isFinite(m.max) || m.max > 1e6 * m.max0;
  return (
    <DemoShell
      visual={
        <>
          <LabCanvas
            canvasRef={canvasRef}
            aspect="aspect-[3/4] sm:aspect-[16/9]"
            label={`FTCS finite-difference solution of the ${params.dim}D heat equation with mesh ratio r = ${params.r} (stability limit ${limit}) and ${params.bc} boundaries. Left: ${params.dim === 1 ? "temperature profile" : "temperature field as a colour map"}; right: total heat relative to its initial value. Step ${m.step}.`}
          />
          {unstable && (
            <Notice tone="warning">
              r = {params.r.toFixed(2)} exceeds the FTCS stability limit r ≤ {params.dim === 1 ? "1/2" : "1/4"}. The highest-frequency mode is amplified by |1 − {params.dim === 1 ? 4 : 8}r| = {Math.abs(1 - (params.dim === 1 ? 4 : 8) * params.r).toFixed(2)} per step — round-off grows into a {params.dim === 1 ? "sawtooth" : "checkerboard"} and the solution blows up.
            </Notice>
          )}
        </>
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(params.speed)} onReset={() => { setRunning(false); reset(params); }} />
          <SelectControl label="Dimension" value={String(params.dim) as "1" | "2"} options={[{ value: "1", label: "1D rod" }, { value: "2", label: "2D plate (Web Worker)" }]} onChange={(v) => update({ dim: v === "2" ? 2 : 1 })} />
          <RangeControl label="Mesh ratio r = αΔt/Δx²" value={params.r} min={0.02} max={0.7} step={0.01} onChange={(r) => update({ r })} format={(v) => v.toFixed(2)} hint={`Stable iff r ≤ ${limit}`} />
          <SelectControl<HeatBoundary> label="Boundary condition" value={params.bc} options={[{ value: "insulated", label: "Insulated (zero flux)" }, { value: "dirichlet", label: "Fixed temperature u = 0" }]} onChange={(bc) => update({ bc })} />
          {params.dim === 1 ? (
            <SelectControl<Init1D> label="Initial condition" value={params.init1} options={[{ value: "step", label: "Step (hot middle)" }, { value: "spike", label: "Point spike" }, { value: "sine", label: "Sine mode" }, { value: "random", label: "Random" }]} onChange={(init1) => update({ init1 })} />
          ) : (
            <SelectControl<Init2D> label="Initial condition" value={params.init2} options={[{ value: "two-spots", label: "Two hot spots" }, { value: "spot", label: "Single spot" }, { value: "square", label: "Hot square" }, { value: "random", label: "Random" }]} onChange={(init2) => update({ init2 })} />
          )}
          <SelectControl
            label="Grid points per side"
            value={String(params.n)}
            options={(params.dim === 1 ? [50, 100, 200] : [40, 80, 120]).map((v) => ({ value: String(v), label: String(v) }))}
            onChange={(v) => update({ n: Number(v) })}
          />
          <RangeControl label="Steps per frame" value={params.speed} min={1} max={50} onChange={(speed) => update({ speed })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Time steps", value: fmtInt(m.step) },
            { label: "Mesh ratio r", value: fmt(params.r, 2) },
            { label: "Stability limit", value: params.dim === 1 ? "½" : "¼", text: String(limit) },
            { label: "Stable?", value: unstable ? "no" : "yes", tone: unstable ? "bad" : "good" },
            { label: "Total heat Σu", value: fmt(m.heat, 6) },
            { label: "Initial heat", value: fmt(m.heat0, 6) },
            { label: "Max |u|", value: fmt(m.max, 4), tone: blown ? "bad" : "default" },
          ]}
        />
      }
    />
  );
}

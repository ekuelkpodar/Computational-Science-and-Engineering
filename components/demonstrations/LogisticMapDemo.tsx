"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { bifurcationDiagram, detectPeriod, logisticFixedPoint, logisticStep, lyapunovExponent, type BifurcationRequest, type BifurcationResult } from "@/lib/simulations/logistic";
import { createWorkerClient, type WorkerClient } from "@/lib/simulations/workerClient";
import { CheckboxControl, DemoShell, LabCanvas, MetricsPanel, PlaybackControls, RangeControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, legend, polyline, splitRect } from "./plot";

interface Params {
  r: number;
  x0: number;
  rMin: number;
  rMax: number;
  sweep: boolean;
}
const SERIES = 120;
const ROWS = 260;
const COLUMNS = 640;

/** Render attractor samples as a density image (one pixel column per r value). */
function buildDensityCanvas(b: BifurcationResult, fg: string): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = b.columns;
  cv.height = ROWS;
  const ctx = cv.getContext("2d");
  if (!ctx) return null;
  const hex = /^#([0-9a-f]{6})$/i.exec(fg);
  const n = hex ? parseInt(hex[1], 16) : 0x0f172a;
  const col: [number, number, number] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const counts = new Uint16Array(b.columns * ROWS);
  for (let cIdx = 0; cIdx < b.columns; cIdx++)
    for (let k = 0; k < b.keep; k++) {
      const x = b.xs[cIdx * b.keep + k];
      const row = Math.min(ROWS - 1, Math.max(0, Math.floor((1 - x) * ROWS)));
      counts[row * b.columns + cIdx]++;
    }
  const img = ctx.createImageData(b.columns, ROWS);
  for (let i = 0; i < counts.length; i++) {
    const a = counts[i] ? Math.min(1, 0.25 + Math.log1p(counts[i]) / 3) : 0;
    img.data[4 * i] = col[0];
    img.data[4 * i + 1] = col[1];
    img.data[4 * i + 2] = col[2];
    img.data[4 * i + 3] = Math.round(a * 255);
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

export default function LogisticMapDemo() {
  const [params, setParams] = useState<Params>({ r: 3.2, x0: 0.2, rMin: 2.5, rMax: 4, sweep: false });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const orbit = useRef<number[]>([params.x0]);
  const bif = useRef<BifurcationResult | null>(null);
  const density = useRef<HTMLCanvasElement | null>(null);
  const densityColor = useRef("");
  const count = useRef(0);
  const client = useRef<WorkerClient<BifurcationRequest, BifurcationResult> | null>(null);
  const [computing, setComputing] = useState(false);
  const [m, publish] = useThrottledState({ r: params.r, x: params.x0, n: 0 });

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const p = paramsRef.current;
    const wide = w >= 560;
    const [top, bottom] = splitRect({ x: 0, y: 0, w, h }, [1, 1.25], "v", 10);
    const [cob, ts] = wide ? splitRect(top, [1, 1.6], "h", 12) : splitRect(top, [1, 1.6], "h", 8);
    const o = orbit.current;

    // Cobweb diagram
    const ac = new Axes(cob, { x: [0, 1], y: [0, 1], xTicks: 2, yTicks: 2, title: "Cobweb", xLabel: "xₙ" }, { l: 30, r: 6, t: 18, b: 26 });
    ac.draw(ctx, c, { grid: false });
    const xs = Array.from({ length: 101 }, (_, i) => i / 100);
    polyline(ctx, ac, xs, xs.map((x) => p.r * x * (1 - x)), c.fg, 1.5);
    polyline(ctx, ac, [0, 1], [0, 1], c.fgSubtle, 1, [3, 3]);
    const tail = o.slice(-60);
    if (tail.length > 1) {
      const cx: number[] = [tail[0]];
      const cy: number[] = [tail[0]];
      for (let i = 0; i < tail.length - 1; i++) {
        cx.push(tail[i], tail[i + 1]);
        cy.push(tail[i + 1], tail[i + 1]);
      }
      polyline(ctx, ac, cx, cy, c.accent, 1);
    }

    // Time series
    const seg = o.slice(-SERIES);
    const n0 = o.length - seg.length;
    const at = new Axes(ts, { x: [n0, n0 + SERIES], y: [0, 1], title: `Time series (r = ${p.r.toFixed(3)})`, xLabel: "n", yTicks: 2 });
    at.draw(ctx, c);
    polyline(ctx, at, seg.map((_, i) => n0 + i), seg, c.accent, 1.2);
    if (p.r > 1 && p.r < 3) polyline(ctx, at, [n0, n0 + SERIES], [logisticFixedPoint(p.r), logisticFixedPoint(p.r)], c.teal, 1, [4, 3]);

    // Bifurcation density + Lyapunov strip
    const [bArea, lArea] = splitRect(bottom, [5, 1], "v", 4);
    const ab = new Axes(bArea, { x: [p.rMin, p.rMax], y: [0, 1], title: "Bifurcation diagram", yTicks: 2 }, { l: 46, r: 10, t: 18, b: 6 });
    ab.draw(ctx, c);
    const b = bif.current;
    if (b && densityColor.current !== c.fg) {
      density.current = buildDensityCanvas(b, c.fg);
      densityColor.current = c.fg;
    }
    if (b && density.current) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(density.current, ab.area.x, ab.area.y, ab.area.w, ab.area.h);
      ctx.restore();
    }
    const al = new Axes(lArea, { x: [p.rMin, p.rMax], y: [-2, 1], yTicks: 1, xLabel: "r" }, { l: 46, r: 10, t: 2, b: 26 });
    al.draw(ctx, c, { grid: false });
    if (b) {
      const bw = al.area.w / b.columns + 0.5;
      for (let k = 0; k < b.columns; k++) {
        const l = b.lyapunov[k];
        ctx.fillStyle = l > 0 ? c.violet : c.teal;
        ctx.globalAlpha = Math.min(1, 0.25 + Math.abs(l));
        ctx.fillRect(al.area.x + (k / b.columns) * al.area.w, al.area.y, bw, al.area.h);
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = c.fgMuted;
    ctx.font = "10px ui-sans-serif, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.fillText("λ", al.area.x - 5, al.area.y + al.area.h / 2);
    // current r marker
    if (p.r >= p.rMin && p.r <= p.rMax) {
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ab.sx(p.r), ab.area.y);
      ctx.lineTo(ab.sx(p.r), al.area.y + al.area.h);
      ctx.stroke();
    }
    legend(ctx, ab, c, [
      { label: "λ < 0 (stable)", color: c.teal },
      { label: "λ > 0 (chaos)", color: c.violet },
    ], "tl");
  });

  const computeBifurcation = useCallback(
    async (p: Params) => {
      if (!client.current) return;
      setComputing(true);
      try {
        const res = await client.current.run({ rMin: p.rMin, rMax: p.rMax, columns: COLUMNS, transient: 600, keep: 200 });
        bif.current = res;
        densityColor.current = "";
        redraw();
      } catch {
        /* superseded by a newer request */
      } finally {
        setComputing(false);
      }
    },
    [redraw],
  );

  useEffect(() => {
    client.current = createWorkerClient<BifurcationRequest, BifurcationResult>(
      () => new Worker(new URL("../../lib/simulations/workers/bifurcation.worker.ts", import.meta.url), { type: "module" }),
      bifurcationDiagram,
    );
    void computeBifurcation(paramsRef.current);
    return () => client.current?.dispose();
  }, [computeBifurcation]);

  const restart = (p: Params) => {
    orbit.current = [p.x0];
    count.current = 0;
    redraw();
    publish({ r: p.r, x: p.x0, n: 0 }, true);
  };

  const update = (patch: Partial<Params>) => {
    let next = { ...params, ...patch };
    if (next.rMax - next.rMin < 0.01) next = { ...next, rMax: Math.min(4, next.rMin + 0.01) };
    setParams(next);
    paramsRef.current = next;
    if ("rMin" in patch || "rMax" in patch) void computeBifurcation(next);
    if ("r" in patch || "x0" in patch) restart(next);
    else redraw();
  };

  const iterate = (steps: number) => {
    const p = paramsRef.current;
    if (p.sweep) {
      let r = p.r + 0.0015 * steps;
      if (r > p.rMax) r = p.rMin;
      const next = { ...p, r };
      paramsRef.current = next;
      setParams(next);
    }
    const o = orbit.current;
    for (let i = 0; i < steps; i++) o.push(logisticStep(paramsRef.current.r, o[o.length - 1]));
    if (o.length > 4000) o.splice(0, o.length - 2000);
    count.current += steps;
    redraw();
    publish({ r: paramsRef.current.r, x: o[o.length - 1], n: count.current });
  };

  useAnimationLoop(running, ({ reduced }) => iterate(reduced ? 20 : 1));

  const lyap = lyapunovExponent(m.r, 0.2, 4000, 1000);
  const period = detectPeriod(m.r, 0.2, 3000, 64, 1e-7);
  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[4/5] sm:aspect-[4/3]"
          label={`Logistic map at r = ${m.r.toFixed(3)}: cobweb diagram, time series of the last ${SERIES} iterates, and bifurcation diagram for r from ${params.rMin} to ${params.rMax} with a Lyapunov-exponent strip (teal stable, violet chaotic). ${period ? `The orbit has period ${period}.` : "The orbit appears aperiodic."}`}
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => iterate(1)} onReset={() => { setRunning(false); restart(paramsRef.current); }} />
          <RangeControl label="Growth rate r" value={params.r} min={0} max={4} step={0.001} onChange={(r) => update({ r })} format={(v) => v.toFixed(3)} />
          <RangeControl label="Initial value x₀" value={params.x0} min={0.001} max={0.999} step={0.001} onChange={(x0) => update({ x0 })} format={(v) => v.toFixed(3)} />
          <CheckboxControl label="Sweep r while running" checked={params.sweep} onChange={(sweep) => update({ sweep })} />
          <div className="space-y-2 border-t border-border pt-3">
            <p className="text-xs font-medium text-fg-muted">Bifurcation window {computing && <span className="text-fg-subtle">(computing in worker…)</span>}</p>
            <RangeControl label="r min" value={params.rMin} min={0} max={3.99} step={0.01} onChange={(rMin) => update({ rMin: Math.min(rMin, params.rMax - 0.01) })} format={(v) => v.toFixed(2)} />
            <RangeControl label="r max" value={params.rMax} min={0.01} max={4} step={0.01} onChange={(rMax) => update({ rMax: Math.max(rMax, params.rMin + 0.01) })} format={(v) => v.toFixed(2)} />
          </div>
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "r", value: fmt(m.r, 4) },
            { label: "Iteration n", value: fmtInt(m.n) },
            { label: "xₙ", value: fmt(m.x, 6) },
            { label: "Fixed point 1 − 1/r", value: m.r > 1 ? fmt(logisticFixedPoint(m.r), 6) : "—", hint: "Stable for 1 < r < 3" },
            { label: "Attractor period", value: period ? String(period) : "aperiodic / > 64" },
            { label: "Lyapunov λ", value: fmt(lyap, 4), tone: lyap > 0 ? "bad" : "good", text: `${fmt(lyap, 4)} (${lyap > 0 ? "chaotic" : "stable"})` },
          ]}
        />
      }
    />
  );
}

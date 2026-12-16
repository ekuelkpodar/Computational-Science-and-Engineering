"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cpu } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { addSamples, createPiState, piEstimate, piStandardError, runPiBatch, type PiBatchRequest, type PiBatchResult, type PiState } from "@/lib/simulations/monteCarloPi";
import { createWorkerClient, type WorkerClient } from "@/lib/simulations/workerClient";
import { DemoShell, LabCanvas, MetricsPanel, NumberControl, PlaybackControls, RangeControl, SelectControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, legend, polyline, responsiveSplit } from "./plot";

const MAX_DRAWN = 20000;
const MAX_ANIMATED = 5_000_000;

interface Params {
  perFrame: number;
  seed: number;
  batch: number;
}

export default function MonteCarloPiDemo() {
  const [params, setParams] = useState<Params>({ perFrame: 200, seed: 7, batch: 10_000_000 });
  const [running, setRunning] = useState(false);
  const state = useRef<PiState>(createPiState(params.seed));
  const ring = useRef({ buf: new Float32Array(MAX_DRAWN * 3), head: 0, count: 0 });
  const scratch = useRef(new Float32Array(3 * 50000));
  const [batch, setBatch] = useState<PiBatchResult | null>(null);
  const [computing, setComputing] = useState(false);
  const client = useRef<WorkerClient<PiBatchRequest, PiBatchResult> | null>(null);
  const [m, publish] = useThrottledState({ n: 0, inside: 0, est: 0 });

  useEffect(() => {
    client.current = createWorkerClient<PiBatchRequest, PiBatchResult>(
      () => new Worker(new URL("../../lib/simulations/workers/monteCarloPi.worker.ts", import.meta.url), { type: "module" }),
      runPiBatch,
    );
    return () => client.current?.dispose();
  }, []);

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const [left, right] = responsiveSplit(w, h, [1, 1.2]);
    const side = Math.min(left.w, left.h);
    const sq = { x: left.x + (left.w - side) / 2, y: left.y, w: side, h: side };
    const ax = new Axes(sq, { x: [0, 1], y: [0, 1], title: "Samples in the unit square", xTicks: 2, yTicks: 2 }, { l: 30, r: 8, t: 18, b: 24 });
    ax.draw(ctx, c, { grid: false });
    const r = ring.current;
    ctx.save();
    ax.clip(ctx);
    const sz = r.count > 5000 ? 1.5 : 2.5;
    for (let i = 0; i < r.count; i++) {
      const k = 3 * i;
      ctx.fillStyle = r.buf[k + 2] ? c.teal : c.violet;
      ctx.fillRect(ax.sx(r.buf[k]) - sz / 2, ax.sy(r.buf[k + 1]) - sz / 2, sz, sz);
    }
    ctx.strokeStyle = c.fg;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ax.sx(0), ax.sy(0), ax.sx(1) - ax.sx(0), -Math.PI / 2, 0);
    ctx.stroke();
    ctx.restore();

    const s = state.current;
    const curve = s.errorCurve;
    const nMax = Math.max(1e4, s.n, batch?.n ?? 0);
    const ex = new Axes(right, { x: [10, nMax], y: [1e-5, 1], logX: true, logY: true, xLabel: "samples N", title: "Absolute error |π̂ − π|" });
    ex.draw(ctx, c);
    const ns = Array.from({ length: 40 }, (_, i) => 10 ** (1 + (Math.log10(nMax) - 1) * (i / 39)));
    polyline(ctx, ex, ns, ns.map(piStandardError), c.fgSubtle, 1.5, [5, 4]);
    if (batch) polyline(ctx, ex, batch.errorCurve.map((p) => p.n), batch.errorCurve.map((p) => Math.max(p.error, 1e-6)), c.violet, 1.2);
    polyline(ctx, ex, curve.map((p) => p.n), curve.map((p) => Math.max(p.error, 1e-6)), c.accent, 1.8);
    legend(ctx, ex, c, [
      { label: "this run", color: c.accent },
      ...(batch ? [{ label: "worker batch", color: c.violet }] : []),
      { label: "std. error ∝ 1/√N", color: c.fgSubtle, dash: true },
    ]);
  });

  const reset = useCallback(
    (seed: number) => {
      state.current = createPiState(seed);
      ring.current.head = 0;
      ring.current.count = 0;
      redraw();
      publish({ n: 0, inside: 0, est: 0 }, true);
    },
    [redraw, publish],
  );

  const draw = (count: number) => {
    const s = state.current;
    const n = Math.min(count, scratch.current.length / 3, MAX_ANIMATED - s.n);
    addSamples(s, n, scratch.current);
    const r = ring.current;
    const keep = Math.min(n, MAX_DRAWN);
    for (let i = n - keep; i < n; i++) {
      r.buf.set(scratch.current.subarray(3 * i, 3 * i + 3), 3 * r.head);
      r.head = (r.head + 1) % MAX_DRAWN;
      r.count = Math.min(MAX_DRAWN, r.count + 1);
    }
    redraw();
    publish({ n: s.n, inside: s.inside, est: piEstimate(s) });
    return s.n < MAX_ANIMATED;
  };

  useAnimationLoop(running, ({ reduced }) => draw(reduced ? params.perFrame * 20 : params.perFrame), () => setRunning(false));

  const runBatch = async () => {
    if (!client.current) return;
    setComputing(true);
    try {
      const res = await client.current.run({ seed: params.seed + 1000, total: params.batch });
      setBatch(res);
    } catch {
      /* superseded */
    } finally {
      setComputing(false);
    }
  };
  useEffect(() => {
    redraw();
  }, [batch, redraw]);

  const err = Math.abs(m.est - Math.PI);
  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[3/4] sm:aspect-[16/9]"
          label={`Monte Carlo estimate of pi. Left: ${fmtInt(m.n)} uniform samples in the unit square, teal inside the quarter circle and violet outside. Right: log-log plot of absolute error against sample count compared with the 1 over square-root N standard error. Current estimate ${fmt(m.est, 5)}.`}
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => draw(params.perFrame)} onReset={() => { setRunning(false); reset(params.seed); }} />
          <RangeControl label="Samples per frame" value={params.perFrame} min={1} max={5000} step={1} onChange={(perFrame) => setParams({ ...params, perFrame })} format={fmtInt} />
          <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => { setParams({ ...params, seed }); reset(seed); }} />
          <div className="space-y-2 border-t border-border pt-3">
            <SelectControl
              label="Background batch size"
              value={String(params.batch)}
              options={[1e6, 1e7, 5e7].map((v) => ({ value: String(v), label: `${fmtInt(v)} samples` }))}
              onChange={(v) => setParams({ ...params, batch: Number(v) })}
            />
            <Button size="sm" onClick={runBatch} disabled={computing} aria-busy={computing}>
              <Cpu className="h-3.5 w-3.5" aria-hidden />
              {computing ? "Computing…" : "Run batch in Web Worker"}
            </Button>
          </div>
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running && !computing}
          items={[
            { label: "Samples N", value: fmtInt(m.n) },
            { label: "Inside circle", value: fmtInt(m.inside) },
            { label: "Estimate π̂", value: m.n ? fmt(m.est, 6) : "—" },
            { label: "|π̂ − π|", value: m.n ? fmt(err, 6) : "—" },
            { label: "Std. error 1.64/√N", value: m.n ? fmt(piStandardError(m.n), 6) : "—" },
            ...(batch
              ? [
                  { label: "Batch N", value: fmtInt(batch.n) },
                  { label: "Batch π̂", value: fmt(batch.estimate, 6) },
                  { label: "Batch |error|", value: fmt(Math.abs(batch.estimate - Math.PI), 6) },
                  { label: "Batch time", value: `${fmt(batch.ms, 0)} ms` },
                ]
              : []),
          ]}
        />
      }
    />
  );
}

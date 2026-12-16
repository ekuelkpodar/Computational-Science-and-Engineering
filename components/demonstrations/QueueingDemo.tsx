"use client";

import { useCallback, useRef, useState } from "react";
import { FastForward } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { createQueueSim, mmcAnalytic, queueLength, queueStats, runUntil, type QueueSim } from "@/lib/simulations/queueing";
import { DemoShell, LabCanvas, MetricsPanel, Notice, NumberControl, PlaybackControls, RangeControl, fmt, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, legend, polyline, splitRect } from "./plot";

interface Params {
  lambda: number;
  mu: number;
  c: number;
  speed: number;
  seed: number;
}
const WINDOW = 60;
const MAX_DRAWN = 40;

function snapshot(s: QueueSim) {
  return { t: s.t, served: s.served, q: queueLength(s), busy: s.departures.length, ...queueStats(s) };
}

export default function QueueingDemo() {
  const [params, setParams] = useState<Params>({ lambda: 0.9, mu: 1, c: 1, speed: 4, seed: 11 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<QueueSim | null>(null);
  const ensure = useCallback(() => {
    const p = paramsRef.current;
    return (sim.current ??= createQueueSim(p.lambda, p.mu, p.c, p.seed, 6000));
  }, []);
  const [m, publish] = useThrottledState(snapshot(createQueueSim(params.lambda, params.mu, params.c, params.seed)));

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const s = ensure();
    const p = paramsRef.current;
    const an = mmcAnalytic(p.lambda, p.mu, p.c);
    const [top, bottom] = splitRect({ x: 0, y: 0, w, h }, [1, 1.5], "v", 12);
    // Servers and queue
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    ctx.fillStyle = c.fgMuted;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(`t = ${s.t.toFixed(1)} — ${queueLength(s)} waiting, ${s.departures.length}/${p.c} servers busy`, top.x + 4, top.y + 2);
    const serverW = Math.min(46, (top.w * 0.35) / p.c - 6);
    const sx0 = top.x + top.w - p.c * (serverW + 6) - 4;
    const sy = top.y + 26;
    const sh = Math.max(24, top.h - 36);
    for (let k = 0; k < p.c; k++) {
      const x = sx0 + k * (serverW + 6);
      const busy = k < s.departures.length;
      ctx.fillStyle = busy ? c.teal : c.surface2;
      ctx.strokeStyle = c.borderStrong;
      ctx.beginPath();
      ctx.roundRect?.(x, sy, serverW, sh, 6);
      if (!ctx.roundRect) ctx.rect(x, sy, serverW, sh);
      ctx.fill();
      ctx.stroke();
      if (busy) {
        ctx.fillStyle = c.surface;
        ctx.beginPath();
        ctx.arc(x + serverW / 2, sy + sh / 2, Math.min(8, serverW / 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const q = queueLength(s);
    const r = Math.max(3, Math.min(8, (sx0 - top.x - 40) / (2.4 * MAX_DRAWN)));
    for (let k = 0; k < Math.min(q, MAX_DRAWN); k++) {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(sx0 - 14 - k * 2.4 * r, sy + sh / 2, r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (q > MAX_DRAWN) {
      ctx.fillStyle = c.fgMuted;
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`+${q - MAX_DRAWN}`, top.x + 4, sy + sh / 2);
    }
    // Trace of number waiting
    const tr = s.trace;
    const t1 = Math.max(WINDOW, s.t);
    const t0 = t1 - WINDOW;
    const visible = tr.filter((e) => e.t >= t0);
    const yMax = Math.max(5, an.stable ? an.Lq * 3 : 0, ...visible.map((e) => e.q)) * 1.1;
    const ax = new Axes(bottom, { x: [t0, t1], y: [0, yMax], title: "Number waiting Lq(t)", xLabel: "simulated time", yTicks: 3 });
    ax.draw(ctx, c);
    const xs: number[] = [];
    const ys: number[] = [];
    let prev = visible.length ? (tr[tr.indexOf(visible[0]) - 1]?.q ?? 0) : q;
    xs.push(t0);
    ys.push(prev);
    for (const e of visible) {
      xs.push(e.t, e.t);
      ys.push(prev, e.q);
      prev = e.q;
    }
    xs.push(s.t);
    ys.push(prev);
    polyline(ctx, ax, xs, ys, c.accent, 1.2);
    const st = queueStats(s);
    polyline(ctx, ax, [t0, t1], [st.meanQueue, st.meanQueue], c.teal, 1.5);
    if (an.stable) polyline(ctx, ax, [t0, t1], [an.Lq, an.Lq], c.violet, 1.5, [5, 4]);
    legend(ctx, ax, c, [
      { label: "Lq(t)", color: c.accent },
      { label: "time-average (sim.)", color: c.teal },
      ...(an.stable ? [{ label: "Erlang C Lq", color: c.violet, dash: true }] : []),
    ]);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      sim.current = createQueueSim(p.lambda, p.mu, p.c, p.seed, 6000);
      redraw();
      publish(snapshot(sim.current), true);
    },
    [redraw, publish],
  );

  const advance = (dtSim: number) => {
    const s = ensure();
    runUntil(s, s.t + dtSim, 200000);
    redraw();
    publish(snapshot(s));
    return queueLength(s) < 1e6;
  };

  useAnimationLoop(running, ({ reduced, dt }) => advance((reduced ? 0.25 : dt) * params.speed), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("speed" in patch) paramsRef.current = next;
    else reset(next);
  };

  const an = mmcAnalytic(params.lambda, params.mu, params.c);
  const cmp = (sim: number, th: number) => (an.stable && m.served > 0 ? `${fmt(sim, 3)} / ${fmt(th, 3)}` : m.served > 0 ? `${fmt(sim, 3)} / ∞` : "—");
  return (
    <DemoShell
      visual={
        <>
          <LabCanvas
            canvasRef={canvasRef}
            aspect="aspect-[4/5] sm:aspect-[16/10]"
            label={`M/M/${params.c} queue with arrival rate ${params.lambda} and service rate ${params.mu} per server, utilisation ${an.rho.toFixed(2)}. Top: servers and waiting customers; bottom: number waiting over the last ${WINDOW} time units with its time average and the Erlang C prediction.`}
          />
          {!an.stable && <Notice tone="warning">ρ = λ/(cμ) = {an.rho.toFixed(2)} ≥ 1: the queue is unstable and grows without bound — there is no steady state.</Notice>}
        </>
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1)} onReset={() => { setRunning(false); reset(params); }}>
            <Button size="sm" onClick={() => advance(Math.max(10000 / params.lambda, 100))} title="Simulate about 10 000 more arrivals at once">
              <FastForward className="h-3.5 w-3.5" aria-hidden />
              Fast-forward
            </Button>
          </PlaybackControls>
          <RangeControl label="Arrival rate λ" value={params.lambda} min={0.05} max={10} step={0.05} onChange={(lambda) => update({ lambda })} format={(v) => v.toFixed(2)} />
          <RangeControl label="Service rate μ (per server)" value={params.mu} min={0.1} max={5} step={0.05} onChange={(mu) => update({ mu })} format={(v) => v.toFixed(2)} />
          <RangeControl label="Servers c" value={params.c} min={1} max={10} onChange={(c) => update({ c })} />
          <RangeControl label="Simulated time per second" value={params.speed} min={1} max={200} onChange={(speed) => update({ speed })} />
          <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => update({ seed })} />
        </>
      }
      metrics={
        <MetricsPanel
          title="Simulated / analytic"
          announce={!running}
          items={[
            { label: "Utilisation ρ", value: cmp(m.utilization, an.rho) },
            { label: "Customers served", value: fmtInt(m.served) },
            { label: "P(wait) vs Erlang C", value: cmp(m.probWait, an.probWait) },
            { label: "Mean wait Wq", value: cmp(m.meanWait, an.Wq) },
            { label: "Mean sojourn W", value: cmp(m.meanSojourn, an.W) },
            { label: "Mean queue Lq", value: cmp(m.meanQueue, an.Lq) },
            { label: "Mean in system L", value: cmp(m.meanInSystem, an.L) },
            { label: "Little: λ̂W (sim.)", value: m.served > 0 ? fmt(m.throughput * m.meanSojourn, 3) : "—", hint: "Should equal simulated L" },
          ]}
        />
      }
    />
  );
}

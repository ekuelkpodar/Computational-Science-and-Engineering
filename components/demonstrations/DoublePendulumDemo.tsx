"use client";

import { useCallback, useRef, useState } from "react";
import { pendulumDerivative, pendulumEnergy, pendulumPositions, relativeEnergyDrift, type PendulumParams } from "@/lib/simulations/doublePendulum";
import { rk4Step } from "@/lib/simulations/ode";
import { DemoShell, LabCanvas, MetricsPanel, PlaybackControls, RangeControl, fmt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, polyline, responsiveSplit } from "./plot";

interface Params {
  theta1: number;
  theta2: number;
  m2: number;
  l2: number;
  h: number;
  trail: number;
}
interface Sim {
  s: number[];
  t: number;
  E0: number;
  trail: { x: number; y: number }[];
  drift: { t: number; d: number }[];
}
const rad = (d: number) => (d * Math.PI) / 180;
const physical = (p: Params): PendulumParams => ({ m1: 1, m2: p.m2, l1: 1, l2: p.l2, g: 9.81 });

function initSim(p: Params): Sim {
  const s = [rad(p.theta1), rad(p.theta2), 0, 0];
  return { s, t: 0, E0: pendulumEnergy(physical(p), s), trail: [], drift: [] };
}

export default function DoublePendulumDemo() {
  const [params, setParams] = useState<Params>({ theta1: 120, theta2: -10, m2: 1, l2: 1, h: 0.002, trail: 600 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<Sim | null>(null);
  const ensure = useCallback(() => (sim.current ??= initSim(paramsRef.current)), []);
  const initialE = pendulumEnergy(physical(params), [rad(params.theta1), rad(params.theta2), 0, 0]);
  const [m, publish] = useThrottledState({ t: 0, E: initialE, E0: initialE, drift: 0, t1: params.theta1, t2: params.theta2 });

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const S = ensure();
    const p = paramsRef.current;
    const pp = physical(p);
    const [left, right] = responsiveSplit(w, h, [1.2, 1]);
    const L = 1 + p.l2;
    const side = Math.min(left.w, left.h);
    const cx = left.x + left.w / 2;
    const cy = left.y + left.h / 2;
    const scale = (side / 2 - 12) / L;
    // trail
    ctx.save();
    ctx.lineWidth = 1.2;
    const tr = S.trail;
    for (let k = 1; k < tr.length; k++) {
      ctx.strokeStyle = c.violet;
      ctx.globalAlpha = (k / tr.length) * 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + tr[k - 1].x * scale, cy + tr[k - 1].y * scale);
      ctx.lineTo(cx + tr[k].x * scale, cy + tr[k].y * scale);
      ctx.stroke();
    }
    ctx.restore();
    const pos = pendulumPositions(pp, S.s);
    ctx.strokeStyle = c.fg;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + pos.x1 * scale, cy + pos.y1 * scale);
    ctx.lineTo(cx + pos.x2 * scale, cy + pos.y2 * scale);
    ctx.stroke();
    ctx.fillStyle = c.fgSubtle;
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(cx + pos.x1 * scale, cy + pos.y1 * scale, 6 + 2 * Math.cbrt(pp.m1), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c.teal;
    ctx.beginPath();
    ctx.arc(cx + pos.x2 * scale, cy + pos.y2 * scale, 4 + 4 * Math.cbrt(pp.m2), 0, Math.PI * 2);
    ctx.fill();
    // energy drift
    const tMax = Math.max(5, S.t);
    const ax = new Axes(right, { x: [0, tMax], y: [1e-16, 1], logY: true, title: "Relative energy drift", xLabel: "time t", yTicks: 4 });
    ax.draw(ctx, c);
    const stride = Math.max(1, Math.floor(S.drift.length / 500));
    const pts = S.drift.filter((_, k) => k % stride === 0);
    polyline(ctx, ax, pts.map((q) => q.t), pts.map((q) => Math.max(q.d, 1e-16)), c.accent, 1.5);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      sim.current = initSim(p);
      redraw();
      publish({ t: 0, E: sim.current.E0, E0: sim.current.E0, drift: 0, t1: p.theta1, t2: p.theta2 }, true);
    },
    [redraw, publish],
  );

  const advance = (dtReal: number) => {
    const S = ensure();
    const p = paramsRef.current;
    const pp = physical(p);
    const f = pendulumDerivative(pp);
    const steps = Math.max(1, Math.min(5000, Math.round(dtReal / p.h)));
    for (let k = 0; k < steps; k++) {
      S.s = rk4Step(f, S.t, S.s, p.h);
      S.t += p.h;
      if (k % Math.max(1, Math.round(0.005 / p.h)) === 0) {
        const pos = pendulumPositions(pp, S.s);
        S.trail.push({ x: pos.x2, y: pos.y2 });
      }
    }
    if (S.trail.length > p.trail) S.trail.splice(0, S.trail.length - p.trail);
    const E = pendulumEnergy(pp, S.s);
    const drift = relativeEnergyDrift(pp, E, S.E0);
    S.drift.push({ t: S.t, d: drift });
    if (S.drift.length > 5000) S.drift = S.drift.filter((_, k) => k % 2 === 0);
    redraw();
    const deg = (r: number) => ((((r * 180) / Math.PI + 180) % 360) + 360) % 360 - 180;
    publish({ t: S.t, E, E0: S.E0, drift, t1: deg(S.s[0]), t2: deg(S.s[1]) });
    return S.s.every(Number.isFinite);
  };

  useAnimationLoop(running, ({ reduced, dt }) => advance(reduced ? 0.25 : Math.min(dt, 1 / 30)), () => setRunning(false));

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("trail" in patch || "h" in patch) {
      paramsRef.current = next;
      redraw();
    } else reset(next);
  };

  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[3/4] sm:aspect-[16/9]"
          label={`Double pendulum integrated with RK4. Left: the pendulum with the trail of the lower bob; right: relative energy drift on a logarithmic scale. Angles theta1 ${m.t1.toFixed(0)} degrees, theta2 ${m.t2.toFixed(0)} degrees; energy drift ${fmt(m.drift)}.`}
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(0.05)} onReset={() => { setRunning(false); reset(params); }} />
          <RangeControl label="Initial θ₁" value={params.theta1} min={-180} max={180} step={1} onChange={(theta1) => update({ theta1 })} format={(v) => `${v}°`} />
          <RangeControl label="Initial θ₂" value={params.theta2} min={-180} max={180} step={1} onChange={(theta2) => update({ theta2 })} format={(v) => `${v}°`} />
          <RangeControl label="Mass ratio m₂/m₁" value={params.m2} min={0.1} max={5} step={0.1} onChange={(m2) => update({ m2 })} format={(v) => v.toFixed(1)} />
          <RangeControl label="Length ratio l₂/l₁" value={params.l2} min={0.2} max={2} step={0.05} onChange={(l2) => update({ l2 })} format={(v) => v.toFixed(2)} />
          <RangeControl label="Time step h" value={Math.log10(params.h)} min={-4} max={-1} step={0.1} onChange={(v) => update({ h: Number((10 ** v).toPrecision(2)) })} format={() => `${params.h} s`} hint="Larger steps → larger energy drift (RK4 error ∝ h⁴)" />
          <RangeControl label="Trail length" value={params.trail} min={0} max={3000} step={50} onChange={(trail) => update({ trail })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Time t", value: `${fmt(m.t, 2)} s` },
            { label: "θ₁, θ₂", value: `${m.t1.toFixed(1)}°, ${m.t2.toFixed(1)}°` },
            { label: "Energy E", value: fmt(m.E, 6) },
            { label: "Initial E₀", value: fmt(m.E0, 6) },
            { label: "Relative drift", value: fmt(m.drift, 2), tone: m.drift < 1e-5 ? "good" : m.drift > 1e-2 ? "bad" : "default", hint: "|E − E₀| / max(|E₀|, (m₁+m₂)gl₁ + m₂gl₂)" },
          ]}
        />
      }
    />
  );
}

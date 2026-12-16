import { describe, expect, it } from "vitest";
import { bifurcationDiagram, detectPeriod, logisticFixedPoint, logisticOrbit, lyapunovExponent } from "@/lib/simulations/logistic";
import { LORENZ_CLASSIC, distance3, lorenzTrajectory, rk4Step } from "@/lib/simulations/lorenz";
import { rk4Step as rk4Generic } from "@/lib/simulations/ode";
import { PENDULUM_DEFAULT, pendulumEnergy, pendulumStep } from "@/lib/simulations/doublePendulum";

describe("logistic map", () => {
  it("converges to the fixed point 1 − 1/r at r = 2.8", () => {
    const orbit = logisticOrbit(2.8, 0.2, 2000);
    expect(orbit[1999]).toBeCloseTo(logisticFixedPoint(2.8), 8);
    expect(detectPeriod(2.8)).toBe(1);
  });
  it("has a period-2 cycle at r = 3.2 matching the analytic 2-cycle", () => {
    expect(detectPeriod(3.2)).toBe(2);
    const r = 3.2;
    const disc = Math.sqrt((r - 3) * (r + 1));
    const expected = [(r + 1 - disc) / (2 * r), (r + 1 + disc) / (2 * r)];
    const tail = logisticOrbit(r, 0.2, 4000).slice(-2).sort();
    expect(tail[0]).toBeCloseTo(expected[0], 8);
    expect(tail[1]).toBeCloseTo(expected[1], 8);
  });
  it("Lyapunov exponent: negative at r = 2.8, ≈ ln 2 at r = 4", () => {
    expect(lyapunovExponent(2.8)).toBeLessThan(0);
    expect(lyapunovExponent(2.8)).toBeCloseTo(Math.log(0.8), 3); // |f'(x*)| = |2 − r|
    const l4 = lyapunovExponent(4, 0.123, 100000);
    expect(l4).toBeGreaterThan(0);
    expect(Math.abs(l4 - Math.LN2)).toBeLessThan(0.02);
  });
  it("bifurcation diagram has one branch at r = 2.9 and many at r = 3.9", () => {
    const res = bifurcationDiagram({ rMin: 2.9, rMax: 3.9, columns: 2, transient: 2000, keep: 200 });
    const distinct = (c: number) => new Set(Array.from(res.xs.slice(c * 200, c * 200 + 200), (v) => v.toFixed(4))).size;
    expect(distinct(0)).toBe(1);
    expect(distinct(1)).toBeGreaterThan(50);
  });
});

describe("Lorenz system (RK4)", () => {
  it("RK4 integrates ẏ = −y to 4th-order accuracy", () => {
    let y = [1];
    const h = 0.1;
    for (let i = 0; i < 10; i++) y = rk4Generic((_t, s) => [-s[0]], 0, y, h);
    expect(Math.abs(y[0] - Math.exp(-1))).toBeLessThan(1e-6);
  });
  it("trajectory stays bounded on the attractor", () => {
    const traj = lorenzTrajectory(LORENZ_CLASSIC, [1, 1, 1], 0.01, 10000);
    for (const s of traj) {
      expect(Math.abs(s[0])).toBeLessThan(30);
      expect(Math.abs(s[1])).toBeLessThan(40);
      expect(s[2]).toBeGreaterThan(-1);
      expect(s[2]).toBeLessThan(60);
    }
  });
  it("two nearby trajectories diverge exponentially", () => {
    let a = [1, 1, 1];
    let b = [1 + 1e-8, 1, 1];
    let maxD = 0;
    for (let i = 0; i < 4000; i++) {
      a = rk4Step(LORENZ_CLASSIC, a, 0.01);
      b = rk4Step(LORENZ_CLASSIC, b, 0.01);
      maxD = Math.max(maxD, distance3(a, b));
    }
    // Separation grows from 1e-8 to the size of the attractor (growth factor > 1e8).
    expect(maxD).toBeGreaterThan(1);
  });
});

describe("double pendulum", () => {
  it("conserves energy to < 1e-3 relative with small dt", () => {
    const p = PENDULUM_DEFAULT;
    let s = [2.0, 1.0, 0, 0];
    const E0 = pendulumEnergy(p, s);
    let maxRel = 0;
    for (let i = 0; i < 5000; i++) {
      s = pendulumStep(p, s, 0.001);
      maxRel = Math.max(maxRel, Math.abs(pendulumEnergy(p, s) - E0) / Math.abs(E0));
    }
    expect(maxRel).toBeLessThan(1e-3);
  });
  it("small oscillations match the linearised normal-mode frequency", () => {
    // For m1=m2, l1=l2=l: ω² = (g/l)(2 ∓ √2). Start in the slow mode θ2 = √2 θ1.
    const p = PENDULUM_DEFAULT;
    const eps = 1e-3;
    let s = [eps, Math.SQRT2 * eps, 0, 0];
    const omega = Math.sqrt((p.g / p.l1) * (2 - Math.SQRT2));
    const T = (2 * Math.PI) / omega;
    const h = 0.0005;
    const steps = Math.round(T / h);
    for (let i = 0; i < steps; i++) s = pendulumStep(p, s, h);
    expect(Math.abs(s[0] - eps)).toBeLessThan(2e-5);
  });
});

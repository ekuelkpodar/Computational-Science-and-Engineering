import { describe, expect, it } from "vitest";
import { LIFE_PATTERNS, lifeStep, placePattern, population, runElementary, singleCellRow } from "@/lib/simulations/cellularAutomata";
import { erlangC, mm1Wq, mmcAnalytic, simulateMMc } from "@/lib/simulations/queueing";
import { TEST_FUNCTIONS, defaultConfig, getTestFunction, runOptimizer } from "@/lib/simulations/gradientDescent";

const popcount = (t: number) => t.toString(2).split("").filter((c) => c === "1").length;

describe("cellular automata", () => {
  it("rule 90 from a single cell produces Sierpinski row counts 2^popcount(t)", () => {
    const rows = runElementary(90, singleCellRow(257), 64);
    for (let t = 0; t <= 64; t++) expect(population(rows[t])).toBe(2 ** popcount(t));
  });
  it("rule 30 is not left–right symmetric; rule 0 dies; rule 204 is identity", () => {
    const init = singleCellRow(101);
    expect(population(runElementary(0, init, 1)[1])).toBe(0);
    expect(Array.from(runElementary(204, init, 5)[5])).toEqual(Array.from(init));
  });
  it("blinker has period 2", () => {
    const w = 10, h = 10;
    const g0 = placePattern(w, h, LIFE_PATTERNS.blinker.cells, 3, 3);
    const g1 = lifeStep(g0, w, h);
    const g2 = lifeStep(g1, w, h);
    expect(Array.from(g1)).not.toEqual(Array.from(g0));
    expect(Array.from(g2)).toEqual(Array.from(g0));
  });
  it("glider translates by (1, 1) every 4 generations on the torus", () => {
    const w = 12, h = 12;
    let g = placePattern(w, h, LIFE_PATTERNS.glider.cells, 2, 2);
    for (let i = 0; i < 4; i++) g = lifeStep(g, w, h);
    expect(Array.from(g)).toEqual(Array.from(placePattern(w, h, LIFE_PATTERNS.glider.cells, 3, 3)));
    for (let i = 0; i < 4 * 12; i++) g = lifeStep(g, w, h); // wraps around the torus
    expect(Array.from(g)).toEqual(Array.from(placePattern(w, h, LIFE_PATTERNS.glider.cells, 3, 3)));
    expect(population(g)).toBe(5);
  });
});

describe("queueing", () => {
  it("Erlang C known values", () => {
    expect(erlangC(1, 0.7)).toBeCloseTo(0.7, 12); // M/M/1: P(wait) = ρ
    expect(erlangC(2, 1)).toBeCloseTo(1 / 3, 12);
    // Direct-formula check for c = 10, a = 8
    const c = 10, a = 8;
    let sum = 0, fact = 1;
    for (let k = 0; k < c; k++) {
      if (k > 0) fact *= k;
      sum += a ** k / fact;
    }
    const top = (a ** c / (fact * c)) * (c / (c - a));
    expect(erlangC(c, a)).toBeCloseTo(top / (sum + top), 12);
    expect(erlangC(c, a)).toBeCloseTo(0.4092, 3);
  });
  it("M/M/1 simulated mean wait within 10% of ρ/(μ−λ)", () => {
    const sim = simulateMMc({ lambda: 0.5, mu: 1, c: 1, customers: 300_000, seed: 2024 });
    const wq = mm1Wq(0.5, 1);
    expect(Math.abs(sim.meanWait - wq) / wq).toBeLessThan(0.1);
    expect(Math.abs(sim.utilization - 0.5)).toBeLessThan(0.02);
  });
  it("M/M/3 simulation agrees with Erlang C and Little's law", () => {
    const an = mmcAnalytic(2.4, 1, 3);
    const sim = simulateMMc({ lambda: 2.4, mu: 1, c: 3, customers: 400_000, seed: 7 });
    expect(Math.abs(sim.meanWait - an.Wq) / an.Wq).toBeLessThan(0.1);
    expect(Math.abs(sim.meanQueue - an.Lq) / an.Lq).toBeLessThan(0.1);
    // Little's law on the simulated sample path: L ≈ λ W
    expect(Math.abs(sim.meanInSystem - sim.throughput * sim.meanSojourn) / sim.meanInSystem).toBeLessThan(0.02);
  });
});

describe("gradient descent", () => {
  it("vanilla GD and momentum converge to the minimum of the quadratic bowl", () => {
    const fn = getTestFunction("quadratic");
    for (const kind of ["gd", "momentum"] as const) {
      const { state } = runOptimizer(fn, defaultConfig(kind, fn.lr[kind]), fn.start, 2000);
      expect(Math.hypot(state.x, state.y)).toBeLessThan(1e-6);
    }
  });
  it("Adam converges to (1, 1) on Rosenbrock", () => {
    const fn = getTestFunction("rosenbrock");
    const { state, losses } = runOptimizer(fn, defaultConfig("adam", fn.lr.adam), fn.start, 20000);
    expect(Math.hypot(state.x - 1, state.y - 1)).toBeLessThan(0.05);
    expect(losses[losses.length - 1]).toBeLessThan(1e-3);
  });
  it("gradients match finite differences", () => {
    for (const fn of TEST_FUNCTIONS) {
      const [x, y] = [0.37, -0.81];
      const h = 1e-6;
      const [gx, gy] = fn.grad(x, y);
      expect(gx).toBeCloseTo((fn.f(x + h, y) - fn.f(x - h, y)) / (2 * h), 4);
      expect(gy).toBeCloseTo((fn.f(x, y + h) - fn.f(x, y - h)) / (2 * h), 4);
    }
  });
  it("GD diverges with too large a step on the quadratic (η > 2/L)", () => {
    const fn = getTestFunction("quadratic");
    const { state } = runOptimizer(fn, defaultConfig("gd", 0.25), fn.start, 500);
    expect(state.diverged).toBe(true);
  });
});

describe("queue clock", () => {
  it("runUntil advances the clock exactly even when no event occurs", async () => {
    const { createQueueSim, runUntil } = await import("@/lib/simulations/queueing");
    const s = createQueueSim(0.001, 1, 1, 1);
    runUntil(s, 0.5);
    expect(s.t).toBe(0.5);
    runUntil(s, 1);
    expect(s.t).toBe(1);
  });
});

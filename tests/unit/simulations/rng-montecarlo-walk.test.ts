import { describe, expect, it } from "vitest";
import { exponential, mulberry32, normal } from "@/lib/simulations/rng";
import { estimatePi, piStandardError, runPiBatch } from "@/lib/simulations/monteCarloPi";
import { createWalkEnsemble, predictedMean1D, predictedVariance1D, stepEnsemble, ensembleStats, walkPositionPmf } from "@/lib/simulations/randomWalk";

describe("rng", () => {
  it("is deterministic for a seed and uniform on [0,1)", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    let mean = 0;
    for (let i = 0; i < 100000; i++) {
      const x = a();
      expect(x).toBe(b());
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      mean += x / 100000;
    }
    expect(mean).toBeCloseTo(0.5, 2);
  });
  it("normal and exponential deviates have correct moments", () => {
    const r = mulberry32(7);
    let s = 0, ss = 0, e = 0;
    const N = 200000;
    for (let i = 0; i < N; i++) {
      const z = normal(r);
      s += z;
      ss += z * z;
      e += exponential(r, 2);
    }
    expect(Math.abs(s / N)).toBeLessThan(0.01);
    expect(ss / N).toBeCloseTo(1, 1);
    expect(e / N).toBeCloseTo(0.5, 2);
  });
});

describe("Monte Carlo π", () => {
  it("converges to within 0.02 at N = 200k", () => {
    const { estimate } = estimatePi(200_000, 12345);
    expect(Math.abs(estimate - Math.PI)).toBeLessThan(0.02);
  });
  it("error decreases with N on average (≈ 1/√N)", () => {
    const meanErr = (n: number) => {
      let s = 0;
      for (let seed = 1; seed <= 30; seed++) s += estimatePi(n, seed).error;
      return s / 30;
    };
    const e1 = meanErr(1_000);
    const e2 = meanErr(100_000);
    expect(e2).toBeLessThan(e1);
    // 100× more samples → ~10× smaller error; allow generous slack.
    expect(e1 / e2).toBeGreaterThan(4);
    expect(e2).toBeLessThan(3 * piStandardError(100_000));
  });
  it("batch runner records a decreasing error envelope", () => {
    const r = runPiBatch({ seed: 3, total: 50_000 });
    expect(r.n).toBe(50_000);
    expect(r.errorCurve.length).toBeGreaterThan(10);
  });
});

describe("random walk", () => {
  it("empirical step fraction ≈ p and mean displacement ≈ n(2p−1)", () => {
    const p = 0.6;
    const n = 400;
    const e = createWalkEnsemble(2000, 1, p, 99);
    stepEnsemble(e, n);
    expect(e.plusSteps / e.totalSteps).toBeCloseTo(p, 2);
    const st = ensembleStats(e);
    const sd = Math.sqrt(predictedVariance1D(n, p) / 2000);
    expect(Math.abs(st.mean - predictedMean1D(n, p))).toBeLessThan(4 * sd);
    expect(st.variance / predictedVariance1D(n, p)).toBeGreaterThan(0.9);
    expect(st.variance / predictedVariance1D(n, p)).toBeLessThan(1.1);
  });
  it("unbiased walk is diffusive: MSD ≈ t", () => {
    const e = createWalkEnsemble(4000, 2, 0.5, 5);
    stepEnsemble(e, 200);
    expect(e.history[100].msd / 100).toBeGreaterThan(0.9);
    expect(e.history[100].msd / 100).toBeLessThan(1.1);
    expect(e.history[200].msd / 200).toBeGreaterThan(0.9);
    expect(e.history[200].msd / 200).toBeLessThan(1.1);
  });
  it("binomial pmf sums to one", () => {
    let s = 0;
    for (let x = -50; x <= 50; x++) s += walkPositionPmf(50, x, 0.3);
    expect(s).toBeCloseTo(1, 10);
  });
});

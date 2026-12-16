import { describe, expect, it } from "vitest";
import { analyticSineDecay, heatInitial1D, heatInitial2D, maxAbs, runHeat1D, runHeat2D, sineMode, totalHeat } from "@/lib/simulations/heat";

describe("FTCS heat equation", () => {
  it("conserves total heat with insulated boundaries (1D and 2D)", () => {
    const u0 = heatInitial1D(101, "step");
    const u = runHeat1D(u0, 0.4, "insulated", 2000);
    expect(totalHeat(u)).toBeCloseTo(totalHeat(u0), 9);
    const v0 = heatInitial2D(40, 30, "two-spots");
    const v = runHeat2D({ u: v0, nx: 40, ny: 30, r: 0.2, bc: "insulated", steps: 500 });
    expect(totalHeat(v)).toBeCloseTo(totalHeat(v0), 9);
  });
  it("matches the analytic decay of the fundamental sine mode", () => {
    const N = 51;
    const L = 1;
    const dx = L / (N - 1);
    const alpha = 1;
    const r = 0.25;
    const dt = (r * dx * dx) / alpha;
    const steps = 800;
    const u = runHeat1D(sineMode(N), r, "dirichlet", steps);
    const amp = u[(N - 1) / 2];
    const exact = analyticSineDecay(1, alpha, L, steps * dt);
    expect(Math.abs(amp - exact) / exact).toBeLessThan(0.01);
  });
  it("is unstable for r > 1/2 in 1D (and stable at r = 1/2)", () => {
    const u0 = heatInitial1D(64, "spike");
    expect(maxAbs(runHeat1D(u0, 0.5, "insulated", 400))).toBeLessThanOrEqual(maxAbs(u0));
    expect(maxAbs(runHeat1D(u0, 0.6, "insulated", 400))).toBeGreaterThan(1e6);
  });
  it("is unstable for r > 1/4 in 2D", () => {
    const u0 = heatInitial2D(32, 32, "spot");
    expect(maxAbs(runHeat2D({ u: u0, nx: 32, ny: 32, r: 0.25, bc: "dirichlet", steps: 300 }))).toBeLessThanOrEqual(1);
    expect(maxAbs(runHeat2D({ u: u0, nx: 32, ny: 32, r: 0.3, bc: "dirichlet", steps: 300 }))).toBeGreaterThan(1e6);
  });
});

import { mulberry32, type Rng } from "./rng";

/**
 * Ensemble of independent lattice random walkers.
 * 1D: each step is +1 with probability p, −1 with probability 1−p.
 * 2D: each step first picks an axis uniformly, then moves +1 (prob p) or −1 (prob 1−p) along it.
 */
export interface WalkEnsemble {
  dim: 1 | 2;
  p: number;
  walkers: number;
  t: number;
  x: Int32Array;
  y: Int32Array;
  /** Total number of + steps taken across all walkers (for the empirical step fraction). */
  plusSteps: number;
  totalSteps: number;
  rng: Rng;
  /** History of (t, mean displacement, mean-squared displacement about origin, variance). */
  history: { t: number; mean: number; msd: number; variance: number }[];
}

export function createWalkEnsemble(walkers: number, dim: 1 | 2, p: number, seed: number): WalkEnsemble {
  return {
    dim,
    p,
    walkers,
    t: 0,
    x: new Int32Array(walkers),
    y: new Int32Array(walkers),
    plusSteps: 0,
    totalSteps: 0,
    rng: mulberry32(seed),
    history: [{ t: 0, mean: 0, msd: 0, variance: 0 }],
  };
}

/** Advance every walker by `steps` lattice steps (mutates the ensemble). */
export function stepEnsemble(e: WalkEnsemble, steps = 1): void {
  const { rng, p, x, y, walkers } = e;
  for (let s = 0; s < steps; s++) {
    for (let i = 0; i < walkers; i++) {
      const plus = rng() < p;
      if (plus) e.plusSteps++;
      const d = plus ? 1 : -1;
      if (e.dim === 1 || rng() < 0.5) x[i] += d;
      else y[i] += d;
    }
    e.totalSteps += walkers;
    e.t++;
    e.history.push({ t: e.t, ...ensembleStats(e) });
  }
}

/** Mean displacement along x (signed, 1D) or along x (2D), MSD = ⟨|r|²⟩ and variance of x. */
export function ensembleStats(e: WalkEnsemble): { mean: number; msd: number; variance: number } {
  let sx = 0;
  let sxx = 0;
  let sr2 = 0;
  for (let i = 0; i < e.walkers; i++) {
    const xi = e.x[i];
    const yi = e.y[i];
    sx += xi;
    sxx += xi * xi;
    sr2 += xi * xi + yi * yi;
  }
  const mean = sx / e.walkers;
  return { mean, msd: sr2 / e.walkers, variance: sxx / e.walkers - mean * mean };
}

/** Predicted mean displacement of a 1D walk after n steps: n(2p − 1). */
export function predictedMean1D(n: number, p: number): number {
  return n * (2 * p - 1);
}

/** Predicted variance of a 1D walk after n steps: 4np(1 − p). */
export function predictedVariance1D(n: number, p: number): number {
  return 4 * n * p * (1 - p);
}

/** Predicted mean-squared displacement ⟨x²⟩ = Var + mean² (1D). For p = ½ this is n (diffusive, MSD ∝ t). */
export function predictedMSD1D(n: number, p: number): number {
  const m = predictedMean1D(n, p);
  return predictedVariance1D(n, p) + m * m;
}

/**
 * 2D walk (axis chosen uniformly, ±1 along it): per-axis drift (2p−1)/2 per step, so
 * ⟨|r|²⟩ = t[1 − (2p−1)²/2] + t²(2p−1)²/2  (= t for p = ½).
 */
export function predictedMSD2D(n: number, p: number): number {
  const b = 2 * p - 1;
  return n * (1 - (b * b) / 2) + (n * n * b * b) / 2;
}

/** Natural log of the Gamma function (Lanczos approximation, g = 7). */
export function logGamma(z: number): number {
  const c = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
    12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  z -= 1;
  let x = c[0];
  for (let i = 1; i < 9; i++) x += c[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * Exact probability that a 1D walk of n steps ends at position x (x ≡ n mod 2):
 * P(X = x) = C(n, k) p^k (1−p)^{n−k} with k = (n + x)/2 plus-steps.
 */
export function walkPositionPmf(n: number, x: number, p: number): number {
  if ((n + x) % 2 !== 0 || Math.abs(x) > n) return 0;
  const k = (n + x) / 2;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logC = logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** Normal (CLT) density approximation for the endpoint distribution, scaled to lattice spacing 2. */
export function walkNormalApprox(n: number, x: number, p: number): number {
  const mu = predictedMean1D(n, p);
  const v = predictedVariance1D(n, p);
  if (v <= 0) return x === mu ? 1 : 0;
  // Positions are spaced by 2, so the probability mass per reachable site is 2 × density.
  return (2 / Math.sqrt(2 * Math.PI * v)) * Math.exp(-((x - mu) ** 2) / (2 * v));
}

/** Histogram of 1D positions: returns { min, counts } with counts[i] for position min + i. */
export function positionHistogram(x: Int32Array): { min: number; counts: number[] } {
  let min = Infinity;
  let max = -Infinity;
  for (const v of x) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (!Number.isFinite(min)) return { min: 0, counts: [] };
  const counts = new Array<number>(max - min + 1).fill(0);
  for (const v of x) counts[v - min]++;
  return { min, counts };
}

import { mulberry32, type Rng } from "./rng";
import { componentSizes, degrees, degreeHistogram, type Graph } from "./graph";

/**
 * Erdős–Rényi G(n, p): each of the n(n−1)/2 pairs is joined independently with probability p.
 * Uses Batagelj–Brandes geometric skipping, O(n + m) expected time.
 */
export function erdosRenyi(n: number, p: number, rng: Rng): Graph {
  const edges: [number, number][] = [];
  if (p <= 0 || n < 2) return { n, edges };
  if (p >= 1) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) edges.push([i, j]);
    return { n, edges };
  }
  const lp = Math.log(1 - p);
  let v = 1;
  let w = -1;
  while (v < n) {
    w += 1 + Math.floor(Math.log(1 - rng()) / lp);
    while (w >= v && v < n) {
      w -= v;
      v++;
    }
    if (v < n) edges.push([v, w]);
  }
  return { n, edges };
}

export function erdosRenyiSeeded(n: number, p: number, seed: number): Graph {
  return erdosRenyi(n, p, mulberry32(seed));
}

/** Fraction of nodes in the largest connected component. */
export function giantComponentFraction(g: Graph): number {
  const s = componentSizes(g);
  return g.n > 0 && s.length ? s[0] / g.n : 0;
}

/**
 * Mean-field prediction for the giant-component fraction S of G(n, c/n) as n → ∞:
 * the largest root of S = 1 − e^{−cS} (S = 0 for c ≤ 1).
 */
export function giantComponentTheory(c: number): number {
  if (c <= 1) return 0;
  let s = 1;
  for (let i = 0; i < 500; i++) {
    const next = 1 - Math.exp(-c * s);
    if (Math.abs(next - s) < 1e-13) return next;
    s = next;
  }
  return s;
}

/** Poisson pmf λ^k e^{−λ}/k!, computed in log-space. */
export function poissonPmf(k: number, lambda: number): number {
  if (k < 0) return 0;
  if (lambda === 0) return k === 0 ? 1 : 0;
  let logFact = 0;
  for (let i = 2; i <= k; i++) logFact += Math.log(i);
  return Math.exp(k * Math.log(lambda) - lambda - logFact);
}

/** Binomial pmf B(n−1, p) for exact ER degree distribution comparison. */
export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0;
  let lc = 0;
  for (let i = 1; i <= k; i++) lc += Math.log(n - k + i) - Math.log(i);
  return Math.exp(lc + k * Math.log(p) + (n - k) * Math.log1p(-p));
}

export interface ErSweepPoint {
  meanDegree: number;
  giant: number;
  theory: number;
}

/** Giant component size across a range of mean degrees c = p(n−1). */
export function giantComponentSweep(n: number, cMax: number, points: number, seed: number): ErSweepPoint[] {
  const rng = mulberry32(seed);
  const out: ErSweepPoint[] = [];
  for (let i = 0; i < points; i++) {
    const c = (cMax * (i + 1)) / points;
    const g = erdosRenyi(n, c / (n - 1), rng);
    out.push({ meanDegree: c, giant: giantComponentFraction(g), theory: giantComponentTheory(c) });
  }
  return out;
}

export function erDegreeStats(g: Graph): { mean: number; variance: number; hist: number[] } {
  const d = degrees(g);
  const mean = d.reduce((a, b) => a + b, 0) / Math.max(1, g.n);
  const variance = d.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, g.n);
  return { mean, variance, hist: degreeHistogram(d) };
}

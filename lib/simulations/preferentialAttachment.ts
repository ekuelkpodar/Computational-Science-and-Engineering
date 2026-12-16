import { mulberry32, type Rng } from "./rng";
import { linearFit, type Graph } from "./graph";

/**
 * Barabási–Albert growth. Starts from a complete graph on m + 1 nodes; each new node attaches
 * m edges to distinct existing nodes chosen with probability ∝ degree. Sampling uses the
 * "repeated nodes" list (each node appears once per incident edge end), so it is exact and O(1)
 * per draw.
 */
export interface BAState {
  m: number;
  n: number;
  edges: [number, number][];
  degree: number[];
  targets: number[];
  rng: Rng;
}

export function createBA(m: number, seed: number): BAState {
  const rng = mulberry32(seed);
  const n0 = m + 1;
  const edges: [number, number][] = [];
  const degree = new Array<number>(n0).fill(0);
  const targets: number[] = [];
  for (let i = 0; i < n0; i++)
    for (let j = i + 1; j < n0; j++) {
      edges.push([i, j]);
      degree[i]++;
      degree[j]++;
      targets.push(i, j);
    }
  return { m, n: n0, edges, degree, targets, rng };
}

/** Add `count` new nodes by preferential attachment (mutates the state). */
export function growBA(s: BAState, count: number): void {
  const chosen = new Set<number>();
  for (let c = 0; c < count; c++) {
    const v = s.n;
    chosen.clear();
    while (chosen.size < s.m) chosen.add(s.targets[Math.floor(s.rng() * s.targets.length)]);
    s.degree.push(0);
    for (const u of chosen) {
      s.edges.push([v, u]);
      s.degree[u]++;
      s.degree[v]++;
      s.targets.push(u, v);
    }
    s.n++;
  }
}

export function barabasiAlbert(n: number, m: number, seed: number): BAState {
  const s = createBA(m, seed);
  growBA(s, Math.max(0, n - s.n));
  return s;
}

export function baGraph(s: BAState): Graph {
  return { n: s.n, edges: s.edges };
}

/** Logarithmically binned degree pdf: bins [k_min·b^i, k_min·b^{i+1}), density normalised by bin width. */
export function logBinnedDistribution(deg: readonly number[], base = 2): { k: number; p: number }[] {
  const kmin = Math.max(1, Math.min(...deg));
  const kmax = Math.max(...deg);
  const out: { k: number; p: number }[] = [];
  const n = deg.length;
  for (let lo = kmin; lo <= kmax; lo *= base) {
    const hi = lo * base;
    let count = 0;
    for (const d of deg) if (d >= lo && d < hi) count++;
    const width = Math.ceil(hi) - Math.ceil(lo); // number of integer degrees in the bin
    if (count > 0) out.push({ k: Math.sqrt(lo * (hi - 1)), p: count / (n * Math.max(1, width)) });
  }
  return out;
}

/** Least-squares slope of log p(k) vs log k on the log-binned distribution (≈ −γ). */
export function powerLawSlope(deg: readonly number[]): { slope: number; r2: number } {
  const bins = logBinnedDistribution(deg);
  const fit = linearFit(bins.map((b) => Math.log10(b.k)), bins.map((b) => Math.log10(b.p)));
  return { slope: fit.slope, r2: fit.r2 };
}

/**
 * Discrete power-law exponent by the Clauset–Shalizi–Newman approximate MLE:
 * γ ≈ 1 + n [Σ ln(k_i / (k_min − ½))]^{−1}, over k_i ≥ k_min.
 */
export function powerLawMLE(deg: readonly number[], kmin: number): number {
  let n = 0;
  let s = 0;
  for (const d of deg) if (d >= kmin) {
    n++;
    s += Math.log(d / (kmin - 0.5));
  }
  return n > 0 && s > 0 ? 1 + n / s : NaN;
}

/** Asymptotic BA degree distribution p(k) = 2m(m+1) / (k(k+1)(k+2)) for k ≥ m. */
export function baTheoryPmf(k: number, m: number): number {
  return k < m ? 0 : (2 * m * (m + 1)) / (k * (k + 1) * (k + 2));
}

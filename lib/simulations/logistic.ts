/** The logistic map x_{n+1} = r x_n (1 − x_n). */

export function logisticStep(r: number, x: number): number {
  return r * x * (1 - x);
}

/** Orbit x_0, x_1, …, x_{n−1}. */
export function logisticOrbit(r: number, x0: number, n: number): number[] {
  const out = new Array<number>(n);
  let x = x0;
  for (let i = 0; i < n; i++) {
    out[i] = x;
    x = logisticStep(r, x);
  }
  return out;
}

/** Non-trivial fixed point x* = 1 − 1/r (stable for 1 < r < 3). */
export function logisticFixedPoint(r: number): number {
  return 1 - 1 / r;
}

/**
 * Lyapunov exponent λ = lim (1/N) Σ ln |f'(x_n)| = lim (1/N) Σ ln |r (1 − 2 x_n)|.
 * λ < 0 indicates a stable periodic orbit, λ > 0 chaos. At r = 4, λ = ln 2 exactly.
 */
export function lyapunovExponent(r: number, x0 = 0.2, n = 5000, transient = 1000): number {
  let x = x0;
  for (let i = 0; i < transient; i++) x = logisticStep(r, x);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    sum += Math.log(Math.max(Math.abs(r * (1 - 2 * x)), 1e-300));
    x = logisticStep(r, x);
  }
  return sum / n;
}

/** Detect the period (≤ maxPeriod) of the attractor after a transient; 0 if none found. */
export function detectPeriod(r: number, x0 = 0.2, transient = 5000, maxPeriod = 64, tol = 1e-6): number {
  let x = x0;
  for (let i = 0; i < transient; i++) x = logisticStep(r, x);
  const orbit = logisticOrbit(r, x, maxPeriod + 1);
  for (let p = 1; p <= maxPeriod; p++) if (Math.abs(orbit[p] - orbit[0]) < tol) return p;
  return 0;
}

export interface BifurcationRequest {
  rMin: number;
  rMax: number;
  columns: number;
  transient: number;
  keep: number;
  x0?: number;
}
export interface BifurcationResult {
  rMin: number;
  rMax: number;
  columns: number;
  keep: number;
  /** columns × keep attractor samples, column-major: xs[c * keep + k]. */
  xs: Float32Array;
  /** Lyapunov exponent per column, estimated from the same `keep` iterates. */
  lyapunov: Float32Array;
}

/** Bifurcation diagram: for each r, discard a transient then record `keep` iterates. */
export function bifurcationDiagram(req: BifurcationRequest): BifurcationResult {
  const { rMin, rMax, columns, transient, keep } = req;
  const xs = new Float32Array(columns * keep);
  const lyapunov = new Float32Array(columns);
  for (let c = 0; c < columns; c++) {
    const r = columns === 1 ? rMin : rMin + ((rMax - rMin) * c) / (columns - 1);
    let x = req.x0 ?? 0.5 + 1e-3;
    for (let i = 0; i < transient; i++) x = r * x * (1 - x);
    let sum = 0;
    for (let k = 0; k < keep; k++) {
      xs[c * keep + k] = x;
      sum += Math.log(Math.max(Math.abs(r * (1 - 2 * x)), 1e-300));
      x = r * x * (1 - x);
    }
    lyapunov[c] = sum / keep;
  }
  return { rMin, rMax, columns, keep, xs, lyapunov };
}

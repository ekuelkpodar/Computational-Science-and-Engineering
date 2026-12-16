import { mulberry32, type Rng } from "./rng";

/**
 * Monte Carlo estimation of π: draw (x, y) ~ U([0,1]²); the fraction inside the quarter
 * disc x² + y² ≤ 1 estimates π/4. The estimator is unbiased with standard error
 * 4·sqrt(p(1−p)/N), p = π/4 — i.e. the error falls like 1/√N.
 */
export interface PiState {
  rng: Rng;
  n: number;
  inside: number;
  /** (N, |estimate − π|) recorded at roughly logarithmically spaced checkpoints. */
  errorCurve: { n: number; error: number }[];
  nextCheckpoint: number;
}

export function createPiState(seed: number): PiState {
  return { rng: mulberry32(seed), n: 0, inside: 0, errorCurve: [], nextCheckpoint: 10 };
}

/**
 * Draw `count` samples. If `points` is supplied, the (x, y, inside) triples are written into
 * it (length ≥ 3·count) so a UI can draw them.
 */
export function addSamples(s: PiState, count: number, points?: Float32Array): void {
  const { rng } = s;
  for (let i = 0; i < count; i++) {
    const x = rng();
    const y = rng();
    const hit = x * x + y * y <= 1;
    if (hit) s.inside++;
    s.n++;
    if (points) {
      points[3 * i] = x;
      points[3 * i + 1] = y;
      points[3 * i + 2] = hit ? 1 : 0;
    }
    if (s.n >= s.nextCheckpoint) {
      s.errorCurve.push({ n: s.n, error: Math.abs(piEstimate(s) - Math.PI) });
      s.nextCheckpoint = Math.ceil(s.nextCheckpoint * 1.25);
    }
  }
}

export function piEstimate(s: Pick<PiState, "n" | "inside">): number {
  return s.n === 0 ? 0 : (4 * s.inside) / s.n;
}

/** Theoretical standard error of the estimator after N samples. */
export function piStandardError(n: number): number {
  const p = Math.PI / 4;
  return n > 0 ? 4 * Math.sqrt((p * (1 - p)) / n) : Infinity;
}

/** One-shot estimate with N samples. */
export function estimatePi(n: number, seed: number): { estimate: number; error: number; inside: number } {
  const s = createPiState(seed);
  addSamples(s, n);
  const estimate = piEstimate(s);
  return { estimate, error: Math.abs(estimate - Math.PI), inside: s.inside };
}

export interface PiBatchRequest {
  seed: number;
  total: number;
}
export interface PiBatchResult {
  n: number;
  inside: number;
  estimate: number;
  errorCurve: { n: number; error: number }[];
  ms: number;
}

/** Large batch computation (run in a Web Worker by the UI, synchronously in tests). */
export function runPiBatch(req: PiBatchRequest): PiBatchResult {
  const t0 = typeof performance !== "undefined" ? performance.now() : Date.now();
  const s = createPiState(req.seed);
  addSamples(s, req.total);
  const t1 = typeof performance !== "undefined" ? performance.now() : Date.now();
  return { n: s.n, inside: s.inside, estimate: piEstimate(s), errorCurve: s.errorCurve, ms: t1 - t0 };
}

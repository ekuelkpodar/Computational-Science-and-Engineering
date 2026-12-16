/** 2D test functions and first-order optimisers for the gradient-descent demo. */

export interface TestFunction {
  id: string;
  label: string;
  f: (x: number, y: number) => number;
  grad: (x: number, y: number) => [number, number];
  domain: { x: [number, number]; y: [number, number] };
  minima: [number, number][];
  start: [number, number];
  /** Suggested learning rates per optimiser (stable defaults). */
  lr: Record<OptimizerKind, number>;
}

export type OptimizerKind = "gd" | "momentum" | "adam";

export const TEST_FUNCTIONS: TestFunction[] = [
  {
    id: "quadratic",
    label: "Quadratic bowl ½(x² + 10y²)",
    f: (x, y) => 0.5 * (x * x + 10 * y * y),
    grad: (x, y) => [x, 10 * y],
    domain: { x: [-4, 4], y: [-3, 3] },
    minima: [[0, 0]],
    start: [-3.5, 2.2],
    lr: { gd: 0.15, momentum: 0.05, adam: 0.2 },
  },
  {
    id: "rosenbrock",
    label: "Rosenbrock (1−x)² + 100(y−x²)²",
    f: (x, y) => (1 - x) ** 2 + 100 * (y - x * x) ** 2,
    grad: (x, y) => [-2 * (1 - x) - 400 * x * (y - x * x), 200 * (y - x * x)],
    domain: { x: [-2, 2], y: [-1, 3] },
    minima: [[1, 1]],
    start: [-1.5, 2],
    lr: { gd: 0.001, momentum: 0.0005, adam: 0.02 },
  },
  {
    id: "himmelblau",
    label: "Himmelblau (x²+y−11)² + (x+y²−7)²",
    f: (x, y) => (x * x + y - 11) ** 2 + (x + y * y - 7) ** 2,
    grad: (x, y) => {
      const a = x * x + y - 11;
      const b = x + y * y - 7;
      return [4 * x * a + 2 * b, 2 * a + 4 * y * b];
    },
    domain: { x: [-5, 5], y: [-5, 5] },
    minima: [[3, 2], [-2.805118, 3.131312], [-3.77931, -3.283186], [3.584428, -1.848126]],
    start: [0, -4.5],
    lr: { gd: 0.01, momentum: 0.004, adam: 0.1 },
  },
];

export function getTestFunction(id: string): TestFunction {
  return TEST_FUNCTIONS.find((f) => f.id === id) ?? TEST_FUNCTIONS[0];
}

export interface OptimizerConfig {
  kind: OptimizerKind;
  lr: number;
  /** Momentum coefficient (heavy-ball) or Adam β1. */
  beta1: number;
  /** Adam β2. */
  beta2: number;
  eps: number;
}

export interface OptimizerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mx: number;
  my: number;
  sx: number;
  sy: number;
  t: number;
  diverged: boolean;
}

export function createOptimizerState(start: [number, number]): OptimizerState {
  return { x: start[0], y: start[1], vx: 0, vy: 0, mx: 0, my: 0, sx: 0, sy: 0, t: 0, diverged: false };
}

/**
 * One optimiser update.
 * - gd:       x ← x − η ∇f
 * - momentum: v ← β v − η ∇f;  x ← x + v           (Polyak heavy ball)
 * - adam:     m ← β1 m + (1−β1) g;  s ← β2 s + (1−β2) g²;  x ← x − η m̂ / (√ŝ + ε)
 */
export function optimizerStep(fn: TestFunction, cfg: OptimizerConfig, s: OptimizerState): void {
  if (s.diverged) return;
  const [gx, gy] = fn.grad(s.x, s.y);
  s.t++;
  if (cfg.kind === "gd") {
    s.x -= cfg.lr * gx;
    s.y -= cfg.lr * gy;
  } else if (cfg.kind === "momentum") {
    s.vx = cfg.beta1 * s.vx - cfg.lr * gx;
    s.vy = cfg.beta1 * s.vy - cfg.lr * gy;
    s.x += s.vx;
    s.y += s.vy;
  } else {
    s.mx = cfg.beta1 * s.mx + (1 - cfg.beta1) * gx;
    s.my = cfg.beta1 * s.my + (1 - cfg.beta1) * gy;
    s.sx = cfg.beta2 * s.sx + (1 - cfg.beta2) * gx * gx;
    s.sy = cfg.beta2 * s.sy + (1 - cfg.beta2) * gy * gy;
    const bc1 = 1 - cfg.beta1 ** s.t;
    const bc2 = 1 - cfg.beta2 ** s.t;
    s.x -= (cfg.lr * (s.mx / bc1)) / (Math.sqrt(s.sx / bc2) + cfg.eps);
    s.y -= (cfg.lr * (s.my / bc1)) / (Math.sqrt(s.sy / bc2) + cfg.eps);
  }
  if (!Number.isFinite(s.x) || !Number.isFinite(s.y) || Math.abs(s.x) > 1e6 || Math.abs(s.y) > 1e6) s.diverged = true;
}

export function defaultConfig(kind: OptimizerKind, lr: number): OptimizerConfig {
  return { kind, lr, beta1: 0.9, beta2: 0.999, eps: 1e-8 };
}

/** Run `iters` iterations, returning the path and the loss history. */
export function runOptimizer(fn: TestFunction, cfg: OptimizerConfig, start: [number, number], iters: number): { path: [number, number][]; losses: number[]; state: OptimizerState } {
  const s = createOptimizerState(start);
  const path: [number, number][] = [[s.x, s.y]];
  const losses = [fn.f(s.x, s.y)];
  for (let i = 0; i < iters && !s.diverged; i++) {
    optimizerStep(fn, cfg, s);
    path.push([s.x, s.y]);
    losses.push(fn.f(s.x, s.y));
  }
  return { path, losses, state: s };
}

/** Sample f on a grid (row-major, ny rows × nx columns; row 0 at y = domain.y[0]). */
export function sampleGrid(fn: TestFunction, nx: number, ny: number): Float64Array {
  const g = new Float64Array(nx * ny);
  const [x0, x1] = fn.domain.x;
  const [y0, y1] = fn.domain.y;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = fn.f(x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / (ny - 1));
  return g;
}

/**
 * Marching squares: line segments of the iso-contour `level` in grid-index coordinates
 * (x = column, y = row). Returns a flat array [x1, y1, x2, y2, …].
 */
export function contourSegments(grid: ArrayLike<number>, nx: number, ny: number, level: number): number[] {
  const out: number[] = [];
  const interp = (a: number, b: number) => (Math.abs(b - a) < 1e-300 ? 0.5 : (level - a) / (b - a));
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const v0 = grid[j * nx + i];
      const v1 = grid[j * nx + i + 1];
      const v2 = grid[(j + 1) * nx + i + 1];
      const v3 = grid[(j + 1) * nx + i];
      const idx = (v0 > level ? 1 : 0) | (v1 > level ? 2 : 0) | (v2 > level ? 4 : 0) | (v3 > level ? 8 : 0);
      if (idx === 0 || idx === 15) continue;
      // edge points: bottom (0-1), right (1-2), top (3-2), left (0-3)
      const e = [
        [i + interp(v0, v1), j],
        [i + 1, j + interp(v1, v2)],
        [i + interp(v3, v2), j + 1],
        [i, j + interp(v0, v3)],
      ];
      const seg = (a: number, b: number) => out.push(e[a][0], e[a][1], e[b][0], e[b][1]);
      switch (idx) {
        case 1: case 14: seg(0, 3); break;
        case 2: case 13: seg(0, 1); break;
        case 3: case 12: seg(1, 3); break;
        case 4: case 11: seg(1, 2); break;
        case 5: seg(0, 1); seg(2, 3); break;
        case 6: case 9: seg(0, 2); break;
        case 7: case 8: seg(2, 3); break;
        case 10: seg(0, 3); seg(1, 2); break;
      }
    }
  return out;
}

/** Euclidean distance from (x, y) to the nearest known minimum. */
export function distanceToMinimum(fn: TestFunction, x: number, y: number): number {
  return Math.min(...fn.minima.map(([a, b]) => Math.hypot(x - a, y - b)));
}

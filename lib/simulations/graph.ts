import { mulberry32 } from "./rng";

/** Undirected simple graph as an edge list over nodes 0 … n−1. */
export interface Graph {
  n: number;
  edges: [number, number][];
}

export function adjacency(g: Graph): number[][] {
  const adj: number[][] = Array.from({ length: g.n }, () => []);
  for (const [a, b] of g.edges) {
    adj[a].push(b);
    adj[b].push(a);
  }
  return adj;
}

export function degrees(g: Graph): number[] {
  const d = new Array<number>(g.n).fill(0);
  for (const [a, b] of g.edges) {
    d[a]++;
    d[b]++;
  }
  return d;
}

/** Connected-component sizes (descending) via union–find with path halving. */
export function componentSizes(g: Graph): number[] {
  const parent = new Int32Array(g.n);
  const size = new Int32Array(g.n).fill(1);
  for (let i = 0; i < g.n; i++) parent[i] = i;
  const find = (x: number) => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  for (const [a, b] of g.edges) {
    let ra = find(a);
    let rb = find(b);
    if (ra === rb) continue;
    if (size[ra] < size[rb]) [ra, rb] = [rb, ra];
    parent[rb] = ra;
    size[ra] += size[rb];
  }
  const out: number[] = [];
  for (let i = 0; i < g.n; i++) if (find(i) === i) out.push(size[i]);
  return out.sort((a, b) => b - a);
}

/** Component label per node (labels ordered by component size, 0 = largest). */
export function componentLabels(g: Graph): Int32Array {
  const adj = adjacency(g);
  const label = new Int32Array(g.n).fill(-1);
  const comps: number[][] = [];
  for (let s = 0; s < g.n; s++) {
    if (label[s] !== -1) continue;
    const comp = [s];
    label[s] = comps.length;
    for (let q = 0; q < comp.length; q++) for (const v of adj[comp[q]]) if (label[v] === -1) {
      label[v] = comps.length;
      comp.push(v);
    }
    comps.push(comp);
  }
  const order = comps.map((c, i) => [c.length, i] as const).sort((a, b) => b[0] - a[0]);
  const remap = new Int32Array(comps.length);
  order.forEach(([, i], rank) => (remap[i] = rank));
  for (let i = 0; i < g.n; i++) label[i] = remap[label[i]];
  return label;
}

/** Histogram of degrees: hist[k] = number of nodes with degree k. */
export function degreeHistogram(deg: readonly number[]): number[] {
  const max = deg.reduce((m, d) => Math.max(m, d), 0);
  const h = new Array<number>(max + 1).fill(0);
  for (const d of deg) h[d]++;
  return h;
}

/**
 * Fruchterman–Reingold force-directed layout (deterministic for a given seed).
 * Returns positions in [0, 1]².
 */
export function forceLayout(
  g: Graph,
  seed = 1,
  iterations = 250,
  init?: { x: ArrayLike<number>; y: ArrayLike<number> },
): { x: Float64Array; y: Float64Array } {
  const n = g.n;
  const rng = mulberry32(seed);
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    x[i] = init && i < init.x.length ? init.x[i] : rng();
    y[i] = init && i < init.y.length ? init.y[i] : rng();
  }
  if (n <= 1) return { x: x.fill(0.5), y: y.fill(0.5) };
  const k = Math.sqrt(1 / n);
  const dx = new Float64Array(n);
  const dy = new Float64Array(n);
  let temp = init ? 0.02 : 0.1;
  for (let it = 0; it < iterations; it++) {
    dx.fill(0);
    dy.fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ddx = x[i] - x[j];
        let ddy = y[i] - y[j];
        let d2 = ddx * ddx + ddy * ddy;
        if (d2 < 1e-12) {
          ddx = (rng() - 0.5) * 1e-3;
          ddy = (rng() - 0.5) * 1e-3;
          d2 = ddx * ddx + ddy * ddy;
        }
        const f = (k * k) / d2; // repulsion k²/d, divided by d to normalise direction
        dx[i] += ddx * f;
        dy[i] += ddy * f;
        dx[j] -= ddx * f;
        dy[j] -= ddy * f;
      }
    }
    for (const [a, b] of g.edges) {
      const ddx = x[a] - x[b];
      const ddy = y[a] - y[b];
      const d = Math.sqrt(ddx * ddx + ddy * ddy) || 1e-6;
      const f = d / k; // attraction d²/k, divided by d
      dx[a] -= ddx * f;
      dy[a] -= ddy * f;
      dx[b] += ddx * f;
      dy[b] += ddy * f;
    }
    // weak gravity keeps disconnected components on screen
    for (let i = 0; i < n; i++) {
      dx[i] -= (x[i] - 0.5) * 0.05 * n * k;
      dy[i] -= (y[i] - 0.5) * 0.05 * n * k;
      const d = Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]) || 1e-9;
      const step = Math.min(d, temp);
      x[i] += (dx[i] / d) * step;
      y[i] += (dy[i] / d) * step;
    }
    temp = Math.max(0.002, temp * 0.98);
  }
  // normalise into [0, 1]²
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    minX = Math.min(minX, x[i]); maxX = Math.max(maxX, x[i]);
    minY = Math.min(minY, y[i]); maxY = Math.max(maxY, y[i]);
  }
  const span = Math.max(maxX - minX, maxY - minY) || 1;
  for (let i = 0; i < n; i++) {
    x[i] = 0.5 + (x[i] - (minX + maxX) / 2) / span;
    y[i] = 0.5 + (y[i] - (minY + maxY) / 2) / span;
  }
  return { x, y };
}

/** Ordinary least-squares fit y = a + b x. */
export function linearFit(xs: readonly number[], ys: readonly number[]): { intercept: number; slope: number; r2: number } {
  const n = xs.length;
  if (n < 2) return { intercept: NaN, slope: NaN, r2: NaN };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) {
    sx += xs[i]; sy += ys[i]; sxx += xs[i] * xs[i]; sxy += xs[i] * ys[i]; syy += ys[i] * ys[i];
  }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const intercept = (sy - slope * sx) / n;
  const ssTot = syy - (sy * sy) / n;
  let ssRes = 0;
  for (let i = 0; i < n; i++) ssRes += (ys[i] - intercept - slope * xs[i]) ** 2;
  return { intercept, slope, r2: ssTot > 0 ? 1 - ssRes / ssTot : 1 };
}

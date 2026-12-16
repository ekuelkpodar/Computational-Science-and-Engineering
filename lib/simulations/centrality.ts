import { adjacency, type Graph } from "./graph";

export type { Graph } from "./graph";

/**
 * Zachary's karate club (Zachary 1977): 34 members, 78 friendship ties, 1-indexed as in the
 * original paper. Converted to 0-indexed nodes in KARATE_CLUB below.
 */
const KARATE_EDGES_1: [number, number][] = [
  [1, 2], [1, 3], [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [1, 9], [1, 11], [1, 12], [1, 13], [1, 14], [1, 18], [1, 20], [1, 22], [1, 32],
  [2, 3], [2, 4], [2, 8], [2, 14], [2, 18], [2, 20], [2, 22], [2, 31],
  [3, 4], [3, 8], [3, 9], [3, 10], [3, 14], [3, 28], [3, 29], [3, 33],
  [4, 8], [4, 13], [4, 14],
  [5, 7], [5, 11],
  [6, 7], [6, 11], [6, 17],
  [7, 17],
  [9, 31], [9, 33], [9, 34],
  [10, 34],
  [14, 34],
  [15, 33], [15, 34],
  [16, 33], [16, 34],
  [19, 33], [19, 34],
  [20, 34],
  [21, 33], [21, 34],
  [23, 33], [23, 34],
  [24, 26], [24, 28], [24, 30], [24, 33], [24, 34],
  [25, 26], [25, 28], [25, 32],
  [26, 32],
  [27, 30], [27, 34],
  [28, 34],
  [29, 32], [29, 34],
  [30, 33], [30, 34],
  [31, 33], [31, 34],
  [32, 33], [32, 34],
  [33, 34],
];

export const KARATE_CLUB: Graph = { n: 34, edges: KARATE_EDGES_1.map(([a, b]) => [a - 1, b - 1]) };

export function pathGraph(n: number): Graph {
  return { n, edges: Array.from({ length: Math.max(0, n - 1) }, (_, i) => [i, i + 1] as [number, number]) };
}

export function starGraph(leaves: number): Graph {
  return { n: leaves + 1, edges: Array.from({ length: leaves }, (_, i) => [0, i + 1] as [number, number]) };
}

export function cycleGraph(n: number): Graph {
  return { n, edges: Array.from({ length: n }, (_, i) => [i, (i + 1) % n] as [number, number]) };
}

/** Two complete graphs K_m joined by a path of `bridge` intermediate nodes. */
export function barbellGraph(m: number, bridge: number): Graph {
  const edges: [number, number][] = [];
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) edges.push([i, j]);
  const off = m + bridge;
  for (let i = 0; i < m; i++) for (let j = i + 1; j < m; j++) edges.push([off + i, off + j]);
  let prev = m - 1;
  for (let b = 0; b < bridge; b++) {
    edges.push([prev, m + b]);
    prev = m + b;
  }
  edges.push([prev, off]);
  return { n: 2 * m + bridge, edges };
}

/** w × h square lattice. */
export function gridGraph(w: number, h: number): Graph {
  const edges: [number, number][] = [];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      if (i < w - 1) edges.push([k, k + 1]);
      if (j < h - 1) edges.push([k, k + w]);
    }
  return { n: w * h, edges };
}

/** Degree centrality (raw counts). */
export function degreeCentrality(g: Graph): number[] {
  const d = new Array<number>(g.n).fill(0);
  for (const [a, b] of g.edges) {
    d[a]++;
    d[b]++;
  }
  return d;
}

/** Breadth-first-search distances from s (−1 if unreachable). */
export function bfsDistances(adj: number[][], s: number): Int32Array {
  const dist = new Int32Array(adj.length).fill(-1);
  dist[s] = 0;
  const q = [s];
  for (let h = 0; h < q.length; h++) {
    const v = q[h];
    for (const w of adj[v]) if (dist[w] < 0) {
      dist[w] = dist[v] + 1;
      q.push(w);
    }
  }
  return dist;
}

/**
 * Closeness centrality C(v) = (r − 1) / Σ_u d(v, u) over the r nodes reachable from v, scaled by
 * (r − 1)/(n − 1) for disconnected graphs (Wasserman–Faust correction, as in NetworkX).
 */
export function closenessCentrality(g: Graph): number[] {
  const adj = adjacency(g);
  const out = new Array<number>(g.n).fill(0);
  for (let v = 0; v < g.n; v++) {
    const d = bfsDistances(adj, v);
    let sum = 0;
    let reach = 0;
    for (let u = 0; u < g.n; u++) if (d[u] > 0) {
      sum += d[u];
      reach++;
    }
    if (sum > 0 && g.n > 1) out[v] = (reach / sum) * (reach / (g.n - 1));
  }
  return out;
}

/**
 * One source of Brandes' algorithm (2001): BFS from s counting shortest paths σ, then
 * back-propagation of pair dependencies δ. Adds δ_s(v) into `acc` (directed-pair counts).
 */
export function brandesSingleSource(adj: number[][], s: number, acc: Float64Array): void {
  const n = adj.length;
  const sigma = new Float64Array(n);
  const dist = new Int32Array(n).fill(-1);
  const delta = new Float64Array(n);
  const preds: number[][] = Array.from({ length: n }, () => []);
  const order: number[] = [];
  const queue = new Int32Array(n);
  sigma[s] = 1;
  dist[s] = 0;
  let head = 0;
  let tail = 0;
  queue[tail++] = s;
  while (head < tail) {
    const v = queue[head++];
    order.push(v);
    for (const w of adj[v]) {
      if (dist[w] < 0) {
        dist[w] = dist[v] + 1;
        queue[tail++] = w;
      }
      if (dist[w] === dist[v] + 1) {
        sigma[w] += sigma[v];
        preds[w].push(v);
      }
    }
  }
  for (let i = order.length - 1; i >= 0; i--) {
    const w = order[i];
    for (const v of preds[w]) delta[v] += (sigma[v] / sigma[w]) * (1 + delta[w]);
    if (w !== s) acc[w] += delta[w];
  }
}

/**
 * Betweenness centrality via Brandes' algorithm, O(nm) for unweighted graphs.
 * Undirected: each pair counted once. If `normalized`, divide by (n − 1)(n − 2)/2.
 */
export function betweennessCentrality(g: Graph, normalized = false): number[] {
  const n = g.n;
  const adj = adjacency(g);
  const acc = new Float64Array(n);
  for (let s = 0; s < n; s++) brandesSingleSource(adj, s, acc);
  const scale = normalized && n > 2 ? 2 / ((n - 1) * (n - 2)) : 1;
  return Array.from(acc, (v) => (v / 2) * scale);
}

/** One power-iteration step for eigenvector centrality on (A + I); returns the L1 change. */
export function eigenvectorIterate(adj: number[][], x: Float64Array): { next: Float64Array; change: number; eigenvalue: number } {
  const n = adj.length;
  const y = new Float64Array(n);
  for (let v = 0; v < n; v++) {
    let s = x[v];
    for (const w of adj[v]) s += x[w];
    y[v] = s;
  }
  let norm = 0;
  for (let v = 0; v < n; v++) norm += y[v] * y[v];
  norm = Math.sqrt(norm) || 1;
  let change = 0;
  for (let v = 0; v < n; v++) {
    y[v] /= norm;
    change += Math.abs(y[v] - x[v]);
  }
  return { next: y, change, eigenvalue: norm - 1 };
}

/** One PageRank power-iteration step; returns the L1 change. */
export function pageRankIterate(adj: number[][], pr: Float64Array, damping: number): { next: Float64Array; change: number } {
  const n = adj.length;
  const next = new Float64Array(n);
  let dangling = 0;
  for (let v = 0; v < n; v++) {
    const k = adj[v].length;
    if (k === 0) dangling += pr[v];
    else for (const w of adj[v]) next[w] += pr[v] / k;
  }
  let change = 0;
  for (let v = 0; v < n; v++) {
    next[v] = (1 - damping) / n + damping * (next[v] + dangling / n);
    change += Math.abs(next[v] - pr[v]);
  }
  return { next, change };
}

/**
 * Eigenvector centrality by power iteration on (A + I) — the shift leaves the leading eigenvector
 * unchanged but prevents oscillation on bipartite graphs. Normalised to unit Euclidean length.
 */
export function eigenvectorCentrality(g: Graph, maxIter = 1000, tol = 1e-10): { values: number[]; iterations: number; eigenvalue: number } {
  const adj = adjacency(g);
  const n = g.n;
  let x: Float64Array = new Float64Array(n).fill(1 / Math.sqrt(Math.max(1, n)));
  let it = 0;
  let lambda = 0;
  for (; it < maxIter; it++) {
    const r = eigenvectorIterate(adj, x);
    x = r.next;
    lambda = r.eigenvalue;
    if (r.change < n * tol) break;
  }
  return { values: Array.from(x), iterations: it + 1, eigenvalue: lambda };
}

/**
 * PageRank by power iteration: PR = (1−d)/n + d (Σ_{u→v} PR(u)/k_u + dangling/n).
 * For undirected graphs each edge is treated as two directed arcs.
 */
export function pageRank(g: Graph, damping = 0.85, maxIter = 1000, tol = 1e-12): { values: number[]; iterations: number } {
  const adj = adjacency(g);
  let pr: Float64Array = new Float64Array(g.n).fill(1 / g.n);
  let it = 0;
  for (; it < maxIter; it++) {
    const r = pageRankIterate(adj, pr, damping);
    pr = r.next;
    if (r.change < tol) break;
  }
  return { values: Array.from(pr), iterations: it + 1 };
}

export type CentralityKind = "degree" | "closeness" | "betweenness" | "eigenvector" | "pagerank";

export function computeCentrality(g: Graph, kind: CentralityKind): number[] {
  switch (kind) {
    case "degree":
      return degreeCentrality(g);
    case "closeness":
      return closenessCentrality(g);
    case "betweenness":
      return betweennessCentrality(g);
    case "eigenvector":
      return eigenvectorCentrality(g).values;
    case "pagerank":
      return pageRank(g).values;
  }
}

/** Indices sorted by descending score. */
export function rankNodes(values: readonly number[]): number[] {
  return values.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i);
}

export const REFERENCE_GRAPHS: { id: string; label: string; graph: Graph; nodeLabel?: (i: number) => string }[] = [
  { id: "karate", label: "Zachary karate club (34 nodes, 78 edges)", graph: KARATE_CLUB, nodeLabel: (i) => String(i + 1) },
  { id: "barbell", label: "Barbell: two K6 joined by a 3-node bridge", graph: barbellGraph(6, 3) },
  { id: "star", label: "Star with 12 leaves", graph: starGraph(12) },
  { id: "path", label: "Path P10", graph: pathGraph(10) },
  { id: "cycle", label: "Cycle C12", graph: cycleGraph(12) },
  { id: "grid", label: "5 × 5 lattice", graph: gridGraph(5, 5) },
];

/**
 * Explicit forward-time, centred-space (FTCS) finite differences for the heat equation
 * u_t = α ∇²u. With mesh ratio r = αΔt/Δx², the scheme is
 *   1D: u_i^{n+1} = u_i^n + r (u_{i+1}^n − 2u_i^n + u_{i−1}^n),           stable iff r ≤ 1/2
 *   2D: u_{ij}^{n+1} = u_{ij}^n + r (u_{i±1,j} + u_{i,j±1} − 4u_{ij}),     stable iff r ≤ 1/4
 * (von Neumann analysis; the highest-frequency mode is amplified by |1 − 4r| in 1D and |1 − 8r| in 2D).
 */

export type HeatBoundary = "insulated" | "dirichlet";

export function stabilityLimit(dim: 1 | 2): number {
  return dim === 1 ? 0.5 : 0.25;
}

/** Mesh ratio r = αΔt/Δx². */
export function meshRatio(alpha: number, dt: number, dx: number): number {
  return (alpha * dt) / (dx * dx);
}

/**
 * One FTCS step in 1D.
 * - "insulated": zero-flux (Neumann) boundaries via mirrored ghost cells; Σu is conserved exactly.
 * - "dirichlet": u[0] and u[N−1] are held fixed at their current values.
 */
export function ftcs1DStep(u: Float64Array, r: number, bc: HeatBoundary, out: Float64Array = new Float64Array(u.length)): Float64Array {
  const n = u.length;
  for (let i = 1; i < n - 1; i++) out[i] = u[i] + r * (u[i + 1] - 2 * u[i] + u[i - 1]);
  if (bc === "insulated") {
    out[0] = n > 1 ? u[0] + r * (u[1] - u[0]) : u[0];
    if (n > 1) out[n - 1] = u[n - 1] + r * (u[n - 2] - u[n - 1]);
  } else {
    out[0] = u[0];
    out[n - 1] = u[n - 1];
  }
  return out;
}

/** One FTCS step on an nx × ny grid stored row-major (index j * nx + i). */
export function ftcs2DStep(u: Float64Array, nx: number, ny: number, r: number, bc: HeatBoundary, out: Float64Array = new Float64Array(u.length)): Float64Array {
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      const onEdge = i === 0 || j === 0 || i === nx - 1 || j === ny - 1;
      if (bc === "dirichlet" && onEdge) {
        out[k] = u[k];
        continue;
      }
      const c = u[k];
      // Mirrored ghost cells for insulated boundaries (missing neighbour = self → zero flux).
      const l = i > 0 ? u[k - 1] : c;
      const rr = i < nx - 1 ? u[k + 1] : c;
      const d = j > 0 ? u[k - nx] : c;
      const t = j < ny - 1 ? u[k + nx] : c;
      out[k] = c + r * (l + rr + d + t - 4 * c);
    }
  }
  return out;
}

/** Run `steps` FTCS steps in 1D, returning the final field. */
export function runHeat1D(u0: Float64Array, r: number, bc: HeatBoundary, steps: number): Float64Array {
  let a = Float64Array.from(u0);
  let b = new Float64Array(u0.length);
  for (let s = 0; s < steps; s++) {
    ftcs1DStep(a, r, bc, b);
    [a, b] = [b, a];
  }
  return a;
}

export interface Heat2DRequest {
  u: Float64Array;
  nx: number;
  ny: number;
  r: number;
  bc: HeatBoundary;
  steps: number;
}

/** Run `steps` FTCS steps in 2D (pure; used by the Web Worker and as the synchronous fallback). */
export function runHeat2D(req: Heat2DRequest): Float64Array {
  let a = Float64Array.from(req.u);
  let b = new Float64Array(a.length);
  for (let s = 0; s < req.steps; s++) {
    ftcs2DStep(a, req.nx, req.ny, req.r, req.bc, b);
    [a, b] = [b, a];
  }
  return a;
}

/** Total heat ∫u dV ≈ Σ u · cellVolume. */
export function totalHeat(u: ArrayLike<number>, cellVolume = 1): number {
  let s = 0;
  for (let i = 0; i < u.length; i++) s += u[i];
  return s * cellVolume;
}

export function maxAbs(u: ArrayLike<number>): number {
  let m = 0;
  for (let i = 0; i < u.length; i++) {
    const a = Math.abs(u[i]);
    if (a > m || Number.isNaN(a)) m = Number.isNaN(a) ? Infinity : a;
  }
  return m;
}

/** Sine mode u(x, 0) = A sin(πx/L) on nodes x_i = iΔx, Δx = L/(N−1) (zero Dirichlet ends). */
export function sineMode(n: number, amplitude = 1, mode = 1): Float64Array {
  const u = new Float64Array(n);
  for (let i = 0; i < n; i++) u[i] = amplitude * Math.sin((mode * Math.PI * i) / (n - 1));
  return u;
}

/** Analytic amplitude of sine mode k after time t: A exp(−α (kπ/L)² t). */
export function analyticSineDecay(amplitude: number, alpha: number, L: number, t: number, mode = 1): number {
  return amplitude * Math.exp(-alpha * ((mode * Math.PI) / L) ** 2 * t);
}

/** Initial conditions for the demo. */
export function heatInitial1D(n: number, kind: "spike" | "step" | "sine" | "random", seed = 1): Float64Array {
  const u = new Float64Array(n);
  if (kind === "sine") return sineMode(n);
  if (kind === "spike") u[Math.floor(n / 2)] = n / 4;
  else if (kind === "step") for (let i = Math.floor(n / 4); i < Math.floor((3 * n) / 4); i++) u[i] = 1;
  else {
    let s = seed >>> 0;
    for (let i = 0; i < n; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      u[i] = s / 4294967296;
    }
  }
  return u;
}

export function heatInitial2D(nx: number, ny: number, kind: "spot" | "two-spots" | "square" | "random", seed = 1): Float64Array {
  const u = new Float64Array(nx * ny);
  const put = (cx: number, cy: number, rad: number, v: number) => {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= rad * rad) u[j * nx + i] = v;
  };
  if (kind === "spot") put(nx / 2, ny / 2, Math.max(2, nx / 10), 1);
  else if (kind === "two-spots") {
    put(nx / 3, ny / 2, Math.max(2, nx / 12), 1);
    put((2 * nx) / 3, ny / 3, Math.max(2, nx / 14), 1);
  } else if (kind === "square") {
    for (let j = Math.floor(ny / 3); j < Math.floor((2 * ny) / 3); j++) for (let i = Math.floor(nx / 3); i < Math.floor((2 * nx) / 3); i++) u[j * nx + i] = 1;
  } else {
    let s = seed >>> 0;
    for (let k = 0; k < u.length; k++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      u[k] = s / 4294967296;
    }
  }
  return u;
}

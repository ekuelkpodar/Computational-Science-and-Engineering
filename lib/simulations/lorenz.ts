import { rk4Step as rk4Generic, type Derivative } from "./ode";

export interface LorenzParams {
  sigma: number;
  rho: number;
  beta: number;
}

export const LORENZ_CLASSIC: LorenzParams = { sigma: 10, rho: 28, beta: 8 / 3 };

/** Lorenz (1963): ẋ = σ(y − x), ẏ = x(ρ − z) − y, ż = xy − βz. */
export function lorenzDerivative(p: LorenzParams): Derivative {
  return (_t, s) => [p.sigma * (s[1] - s[0]), s[0] * (p.rho - s[2]) - s[1], s[0] * s[1] - p.beta * s[2]];
}

/** One RK4 step of the Lorenz system. */
export function rk4Step(p: LorenzParams, s: readonly number[], h: number): number[] {
  return rk4Generic(lorenzDerivative(p), 0, s, h);
}

export { rk4Generic };

/** Integrate a trajectory of `steps` RK4 steps. */
export function lorenzTrajectory(p: LorenzParams, s0: readonly number[], h: number, steps: number): number[][] {
  const out: number[][] = [s0.slice()];
  let s = s0.slice();
  const f = lorenzDerivative(p);
  for (let i = 0; i < steps; i++) {
    s = rk4Generic(f, 0, s, h);
    out.push(s);
  }
  return out;
}

export function distance3(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** Non-trivial equilibria C± = (±√(β(ρ−1)), ±√(β(ρ−1)), ρ − 1) (exist for ρ > 1). */
export function lorenzEquilibria(p: LorenzParams): number[][] {
  if (p.rho <= 1) return [[0, 0, 0]];
  const a = Math.sqrt(p.beta * (p.rho - 1));
  return [
    [0, 0, 0],
    [a, a, p.rho - 1],
    [-a, -a, p.rho - 1],
  ];
}

/**
 * Finite-time estimate of the largest Lyapunov exponent from the separation of two
 * trajectories: λ ≈ (1/t) ln(δ(t)/δ0).
 */
export function finiteTimeLyapunov(delta0: number, deltaT: number, t: number): number {
  return t > 0 && delta0 > 0 && deltaT > 0 ? Math.log(deltaT / delta0) / t : 0;
}

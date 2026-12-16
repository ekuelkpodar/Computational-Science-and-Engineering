import { rk4Step } from "./ode";

export interface PendulumParams {
  m1: number;
  m2: number;
  l1: number;
  l2: number;
  g: number;
}

export const PENDULUM_DEFAULT: PendulumParams = { m1: 1, m2: 1, l1: 1, l2: 1, g: 9.81 };

/**
 * Exact equations of motion of the planar double pendulum (point masses, massless rods),
 * state = [θ1, θ2, ω1, ω2], angles measured from the downward vertical.
 */
export function pendulumDerivative(p: PendulumParams) {
  const { m1, m2, l1, l2, g } = p;
  return (_t: number, s: readonly number[]): number[] => {
    const [t1, t2, w1, w2] = s;
    const d = t1 - t2;
    const sd = Math.sin(d);
    const cd = Math.cos(d);
    const den = 2 * m1 + m2 - m2 * Math.cos(2 * d);
    const a1 = (-g * (2 * m1 + m2) * Math.sin(t1) - m2 * g * Math.sin(t1 - 2 * t2) - 2 * sd * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * cd)) / (l1 * den);
    const a2 = (2 * sd * (w1 * w1 * l1 * (m1 + m2) + g * (m1 + m2) * Math.cos(t1) + w2 * w2 * l2 * m2 * cd)) / (l2 * den);
    return [w1, w2, a1, a2];
  };
}

export function pendulumStep(p: PendulumParams, s: readonly number[], h: number): number[] {
  return rk4Step(pendulumDerivative(p), 0, s, h);
}

/** Total mechanical energy T + V (V = 0 at the pivot height). */
export function pendulumEnergy(p: PendulumParams, s: readonly number[]): number {
  const { m1, m2, l1, l2, g } = p;
  const [t1, t2, w1, w2] = s;
  const T = 0.5 * m1 * l1 * l1 * w1 * w1 + 0.5 * m2 * (l1 * l1 * w1 * w1 + l2 * l2 * w2 * w2 + 2 * l1 * l2 * w1 * w2 * Math.cos(t1 - t2));
  const V = -(m1 + m2) * g * l1 * Math.cos(t1) - m2 * g * l2 * Math.cos(t2);
  return T + V;
}

/**
 * Characteristic energy scale (m1 + m2) g l1 + m2 g l2 — the potential-energy depth of the hanging
 * configuration. Used to normalise energy drift so the metric is meaningful even when E0 ≈ 0.
 */
export function pendulumEnergyScale(p: PendulumParams): number {
  return (p.m1 + p.m2) * p.g * p.l1 + p.m2 * p.g * p.l2;
}

/** Relative energy drift |E − E0| / max(|E0|, scale). */
export function relativeEnergyDrift(p: PendulumParams, E: number, E0: number): number {
  return Math.abs(E - E0) / Math.max(Math.abs(E0), pendulumEnergyScale(p));
}

/** Cartesian bob positions (y positive downward). */
export function pendulumPositions(p: PendulumParams, s: readonly number[]): { x1: number; y1: number; x2: number; y2: number } {
  const x1 = p.l1 * Math.sin(s[0]);
  const y1 = p.l1 * Math.cos(s[0]);
  return { x1, y1, x2: x1 + p.l2 * Math.sin(s[1]), y2: y1 + p.l2 * Math.cos(s[1]) };
}

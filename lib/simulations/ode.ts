/** Generic explicit ODE integrators used by the Lorenz and double-pendulum demos. */

export type Derivative = (t: number, y: readonly number[]) => number[];

/** One classical fourth-order Runge–Kutta step: y_{n+1} = y_n + h/6 (k1 + 2k2 + 2k3 + k4). */
export function rk4Step(f: Derivative, t: number, y: readonly number[], h: number): number[] {
  const n = y.length;
  const k1 = f(t, y);
  const y2 = new Array<number>(n);
  for (let i = 0; i < n; i++) y2[i] = y[i] + 0.5 * h * k1[i];
  const k2 = f(t + 0.5 * h, y2);
  const y3 = new Array<number>(n);
  for (let i = 0; i < n; i++) y3[i] = y[i] + 0.5 * h * k2[i];
  const k3 = f(t + 0.5 * h, y3);
  const y4 = new Array<number>(n);
  for (let i = 0; i < n; i++) y4[i] = y[i] + h * k3[i];
  const k4 = f(t + h, y4);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) out[i] = y[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return out;
}

/** Forward Euler step (for comparison only — not used for the demos' trajectories). */
export function eulerStep(f: Derivative, t: number, y: readonly number[], h: number): number[] {
  const k = f(t, y);
  return y.map((yi, i) => yi + h * k[i]);
}

/** Integrate `steps` RK4 steps, returning every state (including the initial one). */
export function integrateRK4(f: Derivative, y0: readonly number[], h: number, steps: number, t0 = 0): number[][] {
  const out: number[][] = [y0.slice()];
  let y = y0.slice();
  for (let i = 0; i < steps; i++) {
    y = rk4Step(f, t0 + i * h, y, h);
    out.push(y);
  }
  return out;
}

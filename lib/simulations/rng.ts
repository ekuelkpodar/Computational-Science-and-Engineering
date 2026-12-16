/**
 * Seeded pseudo-random number generation for the Interactive Lab.
 *
 * Every simulation receives an explicit seed so that results (and unit tests)
 * are reproducible. mulberry32 is a small, fast 32-bit generator with a full
 * 2^32 period — more than adequate for pedagogical Monte Carlo work (it is not
 * cryptographically secure and should not be used for large-scale production
 * statistics where a longer period generator such as PCG64 is preferable).
 */

/** A generator returning uniform deviates in [0, 1). */
export type Rng = () => number;

/** mulberry32 PRNG (Tommy Ettinger). Returns floats in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Convenience alias: create a seeded generator. */
export const createRng = mulberry32;

/** Hash an arbitrary string to a 32-bit seed (FNV-1a). */
export function hashSeed(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Uniform deviate on [a, b). */
export function uniform(rng: Rng, a = 0, b = 1): number {
  return a + (b - a) * rng();
}

/** Uniform integer on {0, …, n−1}. */
export function randInt(rng: Rng, n: number): number {
  return Math.floor(rng() * n);
}

/** Normal deviate via the Box–Muller transform. */
export function normal(rng: Rng, mean = 0, sd = 1): number {
  let u = 0;
  while (u <= Number.MIN_VALUE) u = rng(); // avoid log(0)
  const v = rng();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Exponential deviate with the given rate λ (mean 1/λ), by inversion. */
export function exponential(rng: Rng, rate: number): number {
  return -Math.log(1 - rng()) / rate;
}

/** Bernoulli trial with success probability p. */
export function bernoulli(rng: Rng, p: number): boolean {
  return rng() < p;
}

import { mulberry32 } from "./rng";

/**
 * Elementary cellular automaton (Wolfram code 0–255). The new state of cell i is bit
 * (4·left + 2·centre + right) of the rule number. Boundaries are periodic or fixed at 0.
 */
export function elementaryStep(row: Uint8Array, rule: number, periodic = true, out: Uint8Array = new Uint8Array(row.length)): Uint8Array {
  const n = row.length;
  for (let i = 0; i < n; i++) {
    const l = i > 0 ? row[i - 1] : periodic ? row[n - 1] : 0;
    const r = i < n - 1 ? row[i + 1] : periodic ? row[0] : 0;
    const idx = (l << 2) | (row[i] << 1) | r;
    out[i] = (rule >> idx) & 1;
  }
  return out;
}

export function singleCellRow(width: number): Uint8Array {
  const r = new Uint8Array(width);
  r[Math.floor(width / 2)] = 1;
  return r;
}

export function randomRow(width: number, density: number, seed: number): Uint8Array {
  const rng = mulberry32(seed);
  return Uint8Array.from({ length: width }, () => (rng() < density ? 1 : 0));
}

/** Space–time diagram: rows[0] = initial row, rows[t] after t steps. */
export function runElementary(rule: number, init: Uint8Array, steps: number, periodic = true): Uint8Array[] {
  const rows: Uint8Array[] = [Uint8Array.from(init)];
  for (let t = 0; t < steps; t++) rows.push(elementaryStep(rows[t], rule, periodic));
  return rows;
}

export function population(cells: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < cells.length; i++) s += cells[i];
  return s;
}

/** Binary rule table as an array of 8 bits, index = neighbourhood (111 → 7 … 000 → 0). */
export function ruleTable(rule: number): number[] {
  return Array.from({ length: 8 }, (_, i) => (rule >> i) & 1);
}

/**
 * Conway's Game of Life (B3/S23) on a w × h torus, row-major grid.
 */
export function lifeStep(grid: Uint8Array, w: number, h: number, out: Uint8Array = new Uint8Array(grid.length)): Uint8Array {
  for (let y = 0; y < h; y++) {
    const ym = ((y - 1 + h) % h) * w;
    const y0 = y * w;
    const yp = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const xm = (x - 1 + w) % w;
      const xp = (x + 1) % w;
      const nb = grid[ym + xm] + grid[ym + x] + grid[ym + xp] + grid[y0 + xm] + grid[y0 + xp] + grid[yp + xm] + grid[yp + x] + grid[yp + xp];
      const alive = grid[y0 + x];
      out[y0 + x] = nb === 3 || (alive && nb === 2) ? 1 : 0;
    }
  }
  return out;
}

/** Live-cell coordinates of standard patterns (relative to their top-left corner). */
export const LIFE_PATTERNS: Record<string, { label: string; cells: [number, number][] }> = {
  glider: { label: "Glider", cells: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]] },
  blinker: { label: "Blinker (period 2)", cells: [[0, 1], [1, 1], [2, 1]] },
  rpentomino: { label: "R-pentomino (methuselah)", cells: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]] },
  gosper: {
    label: "Gosper glider gun",
    cells: [
      [24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2], [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3],
      [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5],
      [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8],
    ],
  },
  pulsar: {
    label: "Pulsar (period 3)",
    cells: (() => {
      const c: [number, number][] = [];
      const a = [2, 3, 4, 8, 9, 10];
      for (const x of a) for (const y of [0, 5, 7, 12]) c.push([x, y], [y, x]);
      return c;
    })(),
  },
};

export function placePattern(w: number, h: number, cells: [number, number][], ox: number, oy: number): Uint8Array {
  const g = new Uint8Array(w * h);
  for (const [x, y] of cells) g[((oy + y + h) % h) * w + ((ox + x + w) % w)] = 1;
  return g;
}

export function randomLife(w: number, h: number, density: number, seed: number): Uint8Array {
  const rng = mulberry32(seed);
  return Uint8Array.from({ length: w * h }, () => (rng() < density ? 1 : 0));
}

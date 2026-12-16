/** Small, dependency-free canvas plotting helpers shared by the Interactive Lab demos. */
import type { ThemeColors } from "./lab-kit";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function inset(r: Rect, pad: { l?: number; r?: number; t?: number; b?: number }): Rect {
  const l = pad.l ?? 0, rr = pad.r ?? 0, t = pad.t ?? 0, b = pad.b ?? 0;
  return { x: r.x + l, y: r.y + t, w: Math.max(1, r.w - l - rr), h: Math.max(1, r.h - t - b) };
}

/** Round tick values covering [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) return [min];
  const span = max - min;
  const step0 = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(step0));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  return out;
}

export function tickLabel(v: number): string {
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(0).replace("-", "−");
  return String(Number(v.toPrecision(4))).replace("-", "−");
}

export interface AxesOptions {
  x: [number, number];
  y: [number, number];
  logX?: boolean;
  logY?: boolean;
  xLabel?: string;
  yLabel?: string;
  title?: string;
  xTicks?: number;
  yTicks?: number;
}

/** A 2D Cartesian axes object mapping data → canvas pixels inside a plot rectangle. */
export class Axes {
  readonly area: Rect;
  constructor(readonly outer: Rect, readonly o: AxesOptions, pad = { l: 46, r: 10, t: 18, b: 32 }) {
    this.area = inset(outer, pad);
  }
  private tx(v: number) {
    return this.o.logX ? Math.log10(Math.max(v, 1e-300)) : v;
  }
  private ty(v: number) {
    return this.o.logY ? Math.log10(Math.max(v, 1e-300)) : v;
  }
  sx = (v: number) => {
    const [a, b] = this.o.x.map((d) => this.tx(d));
    return this.area.x + ((this.tx(v) - a) / (b - a || 1)) * this.area.w;
  };
  sy = (v: number) => {
    const [a, b] = this.o.y.map((d) => this.ty(d));
    return this.area.y + this.area.h - ((this.ty(v) - a) / (b - a || 1)) * this.area.h;
  };
  /** Inverse of sx/sy for pointer interaction (linear axes only). */
  invert(px: number, py: number): [number, number] {
    const [x0, x1] = this.o.x;
    const [y0, y1] = this.o.y;
    return [x0 + ((px - this.area.x) / this.area.w) * (x1 - x0), y0 + ((this.area.y + this.area.h - py) / this.area.h) * (y1 - y0)];
  }
  private ticks(dom: [number, number], log: boolean | undefined, n: number): number[] {
    if (!log) return niceTicks(dom[0], dom[1], n);
    const out: number[] = [];
    for (let e = Math.floor(Math.log10(dom[0])); e <= Math.ceil(Math.log10(dom[1])); e++) {
      const v = 10 ** e;
      if (v >= dom[0] * 0.999 && v <= dom[1] * 1.001) out.push(v);
    }
    return out;
  }
  draw(ctx: CanvasRenderingContext2D, c: ThemeColors, opts: { grid?: boolean; frame?: boolean } = {}) {
    const { area } = this;
    ctx.save();
    ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
    ctx.lineWidth = 1;
    const xt = this.ticks(this.o.x, this.o.logX, this.o.xTicks ?? 5);
    const yt = this.ticks(this.o.y, this.o.logY, this.o.yTicks ?? 4);
    if (opts.grid !== false) {
      ctx.strokeStyle = c.border;
      ctx.beginPath();
      for (const v of xt) {
        const px = Math.round(this.sx(v)) + 0.5;
        ctx.moveTo(px, area.y);
        ctx.lineTo(px, area.y + area.h);
      }
      for (const v of yt) {
        const py = Math.round(this.sy(v)) + 0.5;
        ctx.moveTo(area.x, py);
        ctx.lineTo(area.x + area.w, py);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = c.borderStrong;
    if (opts.frame !== false) ctx.strokeRect(area.x + 0.5, area.y + 0.5, area.w - 1, area.h - 1);
    ctx.fillStyle = c.fgSubtle;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (const v of xt) ctx.fillText(this.o.logX ? `10^${Math.round(Math.log10(v))}` : tickLabel(v), this.sx(v), area.y + area.h + 4);
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (const v of yt) ctx.fillText(this.o.logY ? `10^${Math.round(Math.log10(v))}` : tickLabel(v), area.x - 5, this.sy(v));
    ctx.fillStyle = c.fgMuted;
    if (this.o.xLabel) {
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(this.o.xLabel, area.x + area.w, this.outer.y + this.outer.h);
    }
    if (this.o.yLabel || this.o.title) {
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText([this.o.title, this.o.yLabel].filter(Boolean).join(" — "), area.x, this.outer.y + 2);
    }
    ctx.restore();
  }
  clip(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.rect(this.area.x, this.area.y, this.area.w, this.area.h);
    ctx.clip();
  }
}

export function polyline(ctx: CanvasRenderingContext2D, ax: Axes, xs: ArrayLike<number>, ys: ArrayLike<number>, color: string, width = 1.5, dash?: number[]) {
  ctx.save();
  ax.clip(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i];
    if (!Number.isFinite(y) || !Number.isFinite(xs[i])) {
      started = false;
      continue;
    }
    const px = ax.sx(xs[i]);
    const py = Math.max(-1e4, Math.min(1e4, ax.sy(y)));
    if (!started) {
      ctx.moveTo(px, py);
      started = true;
    } else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function dots(ctx: CanvasRenderingContext2D, ax: Axes, xs: ArrayLike<number>, ys: ArrayLike<number>, color: string, r = 2.5) {
  ctx.save();
  ax.clip(ctx);
  ctx.fillStyle = color;
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(ys[i])) continue;
    ctx.beginPath();
    ctx.arc(ax.sx(xs[i]), ax.sy(ys[i]), r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function legend(ctx: CanvasRenderingContext2D, ax: Axes, c: ThemeColors, items: { label: string; color: string; dash?: boolean; dot?: boolean }[], corner: "tr" | "tl" = "tr") {
  ctx.save();
  ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
  const widths = items.map((i) => ctx.measureText(i.label).width + 26);
  const w = Math.max(...widths) + 8;
  const h = items.length * 15 + 6;
  const x = corner === "tr" ? ax.area.x + ax.area.w - w - 4 : ax.area.x + 4;
  const y = ax.area.y + 4;
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = c.surface;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
  items.forEach((it, i) => {
    const yy = y + 10 + i * 15;
    ctx.strokeStyle = it.color;
    ctx.fillStyle = it.color;
    ctx.lineWidth = 2;
    if (it.dot) {
      ctx.beginPath();
      ctx.arc(x + 14, yy, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.setLineDash(it.dash ? [4, 3] : []);
      ctx.beginPath();
      ctx.moveTo(x + 6, yy);
      ctx.lineTo(x + 22, yy);
      ctx.stroke();
    }
    ctx.fillStyle = c.fgMuted;
    ctx.textBaseline = "middle";
    ctx.fillText(it.label, x + 26, yy);
  });
  ctx.restore();
}

/* ------------------------------------------------------------------ colour maps */

type RGB = [number, number, number];

function lerpStops(stops: RGB[], t: number): RGB {
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  const f = x - i;
  const a = stops[i];
  const b = stops[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Perceptually ordered sequential map (viridis-like). */
const SEQ: RGB[] = [[68, 1, 84], [59, 82, 139], [33, 145, 140], [94, 201, 98], [253, 231, 37]];
/** Diverging map (blue–white–red); the mid colour adapts to the theme. */
export function sequential(t: number): RGB {
  return lerpStops(SEQ, t);
}
export function diverging(t: number, dark: boolean): RGB {
  const mid: RGB = dark ? [24, 30, 52] : [247, 247, 247];
  return lerpStops([[33, 102, 172], [103, 169, 207], mid, [239, 138, 98], [178, 24, 43]], t);
}
export function rgb(c: RGB, a = 1): string {
  return `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;
}

/**
 * Draw a scalar field (row-major, row 0 at the top unless flipY) into `rect` through an offscreen
 * ImageData buffer, with nearest-neighbour scaling.
 */
export function drawField(ctx: CanvasRenderingContext2D, rect: Rect, data: ArrayLike<number>, nx: number, ny: number, color: (v: number) => RGB, flipY = false) {
  if (typeof document === "undefined") return;
  const off = document.createElement("canvas");
  off.width = nx;
  off.height = ny;
  const octx = off.getContext("2d");
  if (!octx) return;
  const img = octx.createImageData(nx, ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const src = (flipY ? ny - 1 - j : j) * nx + i;
      const [r, g, b] = color(data[src]);
      const k = 4 * (j * nx + i);
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = 255;
    }
  octx.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(off, rect.x, rect.y, rect.w, rect.h);
  ctx.restore();
}

/** Split a rectangle into vertical or horizontal panels with a gap. */
export function splitRect(r: Rect, fractions: number[], dir: "v" | "h", gap = 8): Rect[] {
  const total = fractions.reduce((a, b) => a + b, 0);
  const avail = (dir === "v" ? r.h : r.w) - gap * (fractions.length - 1);
  let off = 0;
  return fractions.map((f) => {
    const size = (avail * f) / total;
    const out = dir === "v" ? { x: r.x, y: r.y + off, w: r.w, h: size } : { x: r.x + off, y: r.y, w: size, h: r.h };
    off += size + gap;
    return out;
  });
}

/** Mobile-aware layout: side-by-side when wide, stacked when narrow. */
export function responsiveSplit(w: number, h: number, fractions: number[], breakpoint = 560): Rect[] {
  return splitRect({ x: 0, y: 0, w, h }, fractions, w >= breakpoint ? "h" : "v", 12);
}

/* ------------------------------------------------------------------ networks */

export interface NetworkTransform {
  ox: number;
  oy: number;
  s: number;
}

/** Map unit-square layout coordinates into a square region of `rect` with a margin. */
export function networkTransform(rect: Rect, margin = 18): NetworkTransform {
  const side = Math.min(rect.w, rect.h) - 2 * margin;
  return { ox: rect.x + (rect.w - side) / 2, oy: rect.y + (rect.h - side) / 2, s: side };
}

export function drawNetwork(
  ctx: CanvasRenderingContext2D,
  t: NetworkTransform,
  edges: readonly (readonly [number, number])[],
  pos: { x: ArrayLike<number>; y: ArrayLike<number> },
  c: ThemeColors,
  node: (i: number) => { r: number; fill: string; alpha?: number; stroke?: string } | null,
  n: number,
  edgeAlpha = 0.6,
  edgeColor?: (a: number, b: number) => string | null,
) {
  ctx.save();
  ctx.lineWidth = 1;
  ctx.strokeStyle = c.borderStrong;
  ctx.globalAlpha = edgeAlpha;
  ctx.beginPath();
  const custom: [number, number, string][] = [];
  for (const [a, b] of edges) {
    if (a >= n || b >= n) continue;
    const col = edgeColor?.(a, b);
    if (col) {
      custom.push([a, b, col]);
      continue;
    }
    ctx.moveTo(t.ox + pos.x[a] * t.s, t.oy + pos.y[a] * t.s);
    ctx.lineTo(t.ox + pos.x[b] * t.s, t.oy + pos.y[b] * t.s);
  }
  ctx.stroke();
  for (const [a, b, col] of custom) {
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.moveTo(t.ox + pos.x[a] * t.s, t.oy + pos.y[a] * t.s);
    ctx.lineTo(t.ox + pos.x[b] * t.s, t.oy + pos.y[b] * t.s);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {
    const st = node(i);
    if (!st) continue;
    ctx.globalAlpha = st.alpha ?? 1;
    ctx.fillStyle = st.fill;
    ctx.beginPath();
    ctx.arc(t.ox + pos.x[i] * t.s, t.oy + pos.y[i] * t.s, st.r, 0, Math.PI * 2);
    ctx.fill();
    if (st.stroke) {
      ctx.strokeStyle = st.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Index of the node nearest to (px, py) within `maxDist` pixels, or −1. */
export function pickNode(t: NetworkTransform, pos: { x: ArrayLike<number>; y: ArrayLike<number> }, n: number, px: number, py: number, maxDist = 14): number {
  let best = -1;
  let bd = maxDist * maxDist;
  for (let i = 0; i < n; i++) {
    const dx = t.ox + pos.x[i] * t.s - px;
    const dy = t.oy + pos.y[i] * t.s - py;
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}

"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from "react";
import { Pause, Play, RotateCcw, StepForward } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ theme */

export interface ThemeColors {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  borderStrong: string;
  fg: string;
  fgMuted: string;
  fgSubtle: string;
  accent: string;
  teal: string;
  violet: string;
  grid: string;
  dark: boolean;
}

const FALLBACK: ThemeColors = {
  bg: "#fbfcfe", surface: "#ffffff", surface2: "#f6f8fb", border: "#e2e8f0", borderStrong: "#cbd5e1",
  fg: "#0f172a", fgMuted: "#475569", fgSubtle: "#64748b", accent: "#1d4ed8", teal: "#0f766e", violet: "#6d28d9",
  grid: "rgba(15, 23, 42, 0.045)", dark: false,
};

function luminance(color: string): number {
  const m = /^#([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return 1;
  const n = parseInt(m[1], 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/** Read the design tokens from CSS custom properties so canvases follow light/dark mode. */
export function readThemeColors(): ThemeColors {
  if (typeof document === "undefined") return FALLBACK;
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const bg = v("--bg", FALLBACK.bg);
  return {
    bg,
    surface: v("--surface", FALLBACK.surface),
    surface2: v("--surface-2", FALLBACK.surface2),
    border: v("--border", FALLBACK.border),
    borderStrong: v("--border-strong", FALLBACK.borderStrong),
    fg: v("--fg", FALLBACK.fg),
    fgMuted: v("--fg-muted", FALLBACK.fgMuted),
    fgSubtle: v("--fg-subtle", FALLBACK.fgSubtle),
    accent: v("--accent", FALLBACK.accent),
    teal: v("--teal", FALLBACK.teal),
    violet: v("--violet", FALLBACK.violet),
    grid: v("--grid", FALLBACK.grid),
    dark: luminance(bg) < 0.5,
  };
}

/** Subscribe to theme changes (class/style/data attribute on <html>, or OS colour-scheme changes). */
function subscribeTheme(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  mq?.addEventListener?.("change", cb);
  return () => {
    mo.disconnect();
    mq?.removeEventListener?.("change", cb);
  };
}

/* ------------------------------------------------------------------ motion */

function subscribeReducedMotion(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener?.("change", cb);
  return () => mq.removeEventListener?.("change", cb);
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => (typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false),
    () => false,
  );
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Keep a ref pointing at the latest value without touching refs during render. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/**
 * requestAnimationFrame loop active while `running`. With reduced motion the loop ticks at ~4 Hz
 * and passes `reduced = true` so the demo can advance in larger chunks instead of animating smoothly.
 * The loop is cancelled on pause and on unmount. Return `false` from `tick` to stop.
 */
export function useAnimationLoop(running: boolean, tick: (info: { reduced: boolean; dt: number }) => boolean | void, onStop?: () => void) {
  const reduced = usePrefersReducedMotion();
  const tickRef = useLatest(tick);
  const stopRef = useLatest(onStop);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    let alive = true;
    const loop = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      if (!reduced || acc >= 0.25) {
        acc = 0;
        if (tickRef.current({ reduced, dt }) === false) {
          alive = false;
          stopRef.current?.();
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [running, reduced, tickRef, stopRef]);
  return reduced;
}

/** State setter throttled to at most one update per `ms` (the last value always lands). */
export function useThrottledState<T>(initial: T | (() => T), ms = 150): [T, (v: T, immediate?: boolean) => void] {
  const [value, setValue] = useState<T>(initial);
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<T | null>(null);
  const publish = useCallback(
    (v: T, immediate = false) => {
      pending.current = v;
      const now = performance.now();
      if (immediate || now - last.current >= ms) {
        last.current = now;
        if (timer.current) clearTimeout(timer.current);
        timer.current = null;
        setValue(v);
      } else if (!timer.current) {
        timer.current = setTimeout(() => {
          timer.current = null;
          last.current = performance.now();
          setValue(pending.current as T);
        }, ms - (now - last.current));
      }
    },
    [ms],
  );
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return [value, publish];
}

/* ------------------------------------------------------------------ canvas */

export type DrawFn = (ctx: CanvasRenderingContext2D, width: number, height: number, colors: ThemeColors) => void;

/**
 * Canvas sized to its container (ResizeObserver) at device-pixel resolution, redrawn on resize
 * and on theme changes. Call `redraw()` after mutating simulation state.
 */
export function useCanvas(draw: DrawFn) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useLatest(draw);
  const size = useRef({ w: 0, h: 0, dpr: 1 });
  const colors = useRef<ThemeColors>(FALLBACK);
  const redraw = useCallback(() => {
    const c = canvasRef.current;
    if (!c || size.current.w === 0) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = c.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    const { w, h, dpr } = size.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    drawRef.current(ctx, w, h, colors.current);
  }, [drawRef]);

  useEffect(() => {
    const c = canvasRef.current;
    const parent = c?.parentElement;
    if (!c || !parent) return;
    colors.current = readThemeColors();
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (w === 0 || h === 0) return;
      size.current = { w, h, dpr };
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      redraw();
    };
    resize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(resize) : null;
    ro?.observe(parent);
    const unsub = subscribeTheme(() => {
      colors.current = readThemeColors();
      redraw();
    });
    return () => {
      ro?.disconnect();
      unsub();
    };
  }, [redraw]);

  return { canvasRef, redraw, size };
}

export function LabCanvas({
  canvasRef,
  label,
  className,
  aspect = "aspect-[16/10]",
  onPointerDown,
  onPointerMove,
  onPointerLeave,
  description,
}: {
  canvasRef: Ref<HTMLCanvasElement>;
  label: string;
  className?: string;
  aspect?: string;
  onPointerDown?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  onPointerLeave?: (e: React.PointerEvent<HTMLCanvasElement>) => void;
  description?: string;
}) {
  return (
    <figure className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}>
      <div className={cn("relative w-full", aspect)}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={label}
          className={cn("absolute inset-0 h-full w-full", onPointerDown && "cursor-crosshair touch-none")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerLeave={onPointerLeave}
        />
      </div>
      {description && <figcaption className="border-t border-border px-3 py-1.5 text-xs text-fg-subtle">{description}</figcaption>}
    </figure>
  );
}

/* ------------------------------------------------------------------ layout */

export function DemoShell({ visual, controls, metrics, footer }: { visual: ReactNode; controls: ReactNode; metrics: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid gap-4 text-sm lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0 space-y-3">{visual}</div>
      <div className="space-y-4">
        <section aria-label="Simulation controls" className="space-y-3 rounded-xl border border-border bg-surface p-4">{controls}</section>
        {metrics}
        {footer}
      </div>
    </div>
  );
}

export function PlaybackControls({
  running,
  onToggle,
  onReset,
  onStep,
  startLabel = "Start",
  disabled,
  children,
}: {
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  onStep?: () => void;
  startLabel?: string;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Playback">
      <Button variant="primary" size="sm" onClick={onToggle} disabled={disabled}>
        {running ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
        {running ? "Pause" : startLabel}
      </Button>
      {onStep && (
        <Button size="sm" onClick={onStep} disabled={running || disabled}>
          <StepForward className="h-3.5 w-3.5" aria-hidden />
          Step
        </Button>
      )}
      <Button size="sm" onClick={onReset}>
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Reset
      </Button>
      {children}
    </div>
  );
}

export function RangeControl({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  hint,
  disabled,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  hint?: ReactNode;
  disabled?: boolean;
}) {
  const id = useId();
  const shown = format ? format(value) : String(value);
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-fg-muted">{label}</label>
        <output htmlFor={id} className="font-mono text-xs tabular-nums text-fg">{shown}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={shown}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-5 w-full cursor-pointer accent-accent disabled:cursor-not-allowed disabled:opacity-50"
      />
      {hint && <p className="text-[11px] leading-snug text-fg-subtle">{hint}</p>}
    </div>
  );
}

export function SelectControl<T extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-medium text-fg-muted">{label}</label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as T)}
        className="h-8 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}

export function NumberControl({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={id} className="text-xs font-medium text-fg-muted">{label}</label>
      <input
        id={id}
        type="number"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) onChange(v);
        }}
        className="h-8 w-24 rounded-lg border border-border bg-surface px-2 text-right font-mono text-xs tabular-nums text-fg"
      />
    </div>
  );
}

export function CheckboxControl({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-accent" />
      <label htmlFor={id} className="text-xs font-medium text-fg-muted">{label}</label>
    </div>
  );
}

export interface Metric {
  label: string;
  value: ReactNode;
  /** Plain-text version for the screen-reader summary (defaults to value when it is a string/number). */
  text?: string;
  hint?: string;
  tone?: "default" | "good" | "bad";
}

/**
 * Live metrics as a description list. Screen readers get a polite summary that is only updated
 * when `announce` is true (e.g. while paused) and at most every couple of seconds.
 */
export function MetricsPanel({ title = "Live metrics", items, announce }: { title?: string; items: Metric[]; announce: boolean }) {
  const [live, setLive] = useState("");
  const summary = items
    .map((m) => `${m.label}: ${m.text ?? (typeof m.value === "string" || typeof m.value === "number" ? String(m.value) : "")}`)
    .join("; ");
  useEffect(() => {
    if (!announce) return;
    const t = setTimeout(() => setLive(summary), 1500);
    return () => clearTimeout(t);
  }, [announce, summary]);
  return (
    <section aria-label={title} className="rounded-xl border border-border bg-surface p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{title}</h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5">
        {items.map((m) => (
          <div key={m.label} className="contents">
            <dt className="text-xs text-fg-muted" title={m.hint}>{m.label}</dt>
            <dd
              className={cn(
                "text-right font-mono text-xs tabular-nums",
                m.tone === "good" ? "text-teal" : m.tone === "bad" ? "text-rose-600 dark:text-rose-400" : "text-fg",
              )}
            >
              {m.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{live}</p>
    </section>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warning"; children: ReactNode }) {
  return (
    <p
      role={tone === "warning" ? "status" : undefined}
      className={cn(
        "rounded-lg border px-3 py-2 text-xs",
        tone === "warning" ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200" : "border-border bg-surface-2 text-fg-muted",
      )}
    >
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ formatting */

export function fmt(v: number, digits = 3): string {
  if (!Number.isFinite(v)) return Number.isNaN(v) ? "NaN" : v > 0 ? "∞" : "−∞";
  const a = Math.abs(v);
  if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(2).replace("-", "−");
  return v.toFixed(digits).replace("-", "−");
}

export function fmtInt(v: number): string {
  return Math.round(v).toLocaleString("en-US");
}

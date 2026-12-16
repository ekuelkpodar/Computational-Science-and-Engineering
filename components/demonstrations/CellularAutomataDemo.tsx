"use client";

import { useCallback, useRef, useState } from "react";
import { LIFE_PATTERNS, elementaryStep, lifeStep, placePattern, population, randomLife, randomRow, ruleTable, singleCellRow } from "@/lib/simulations/cellularAutomata";
import { DemoShell, LabCanvas, MetricsPanel, NumberControl, PlaybackControls, RangeControl, SelectControl, fmtInt, useAnimationLoop, useCanvas, useThrottledState } from "./lab-kit";
import { Axes, polyline, splitRect } from "./plot";

type Mode = "elementary" | "life";
type Init1 = "single" | "random";
interface Params {
  mode: Mode;
  rule: number;
  init1: Init1;
  pattern: string;
  density: number;
  seed: number;
  speed: number;
}
const W1 = 201;
const H1 = 120;
const LW = 96;
const LH = 64;

interface Sim {
  rows: Uint8Array[];
  grid: Uint8Array;
  gen: number;
  pop: number[];
}

function initSim(p: Params): Sim {
  if (p.mode === "elementary") {
    const row = p.init1 === "single" ? singleCellRow(W1) : randomRow(W1, p.density, p.seed);
    return { rows: [row], grid: new Uint8Array(0), gen: 0, pop: [population(row)] };
  }
  const grid =
    p.pattern === "random"
      ? randomLife(LW, LH, p.density, p.seed)
      : placePattern(LW, LH, LIFE_PATTERNS[p.pattern].cells, p.pattern === "gosper" ? 4 : Math.floor(LW / 2) - 6, p.pattern === "gosper" ? 4 : Math.floor(LH / 2) - 6);
  return { rows: [], grid, gen: 0, pop: [population(grid)] };
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function CellularAutomataDemo() {
  const [params, setParams] = useState<Params>({ mode: "elementary", rule: 90, init1: "single", pattern: "gosper", density: 0.3, seed: 1, speed: 10 });
  const paramsRef = useRef(params);
  const [running, setRunning] = useState(false);
  const sim = useRef<Sim | null>(null);
  const ensure = useCallback(() => (sim.current ??= initSim(paramsRef.current)), []);
  const acc = useRef(0);
  const [m, publish] = useThrottledState({ gen: 0, pop: 1 });

  const cellRect = useRef({ x: 0, y: 0, w: 1, h: 1 });

  const { canvasRef, redraw } = useCanvas((ctx, w, h, c) => {
    const S = ensure();
    const p = paramsRef.current;
    const [main, popArea] = splitRect({ x: 0, y: 0, w, h }, [4, 1], "v", 8);
    const cols = p.mode === "elementary" ? W1 : LW;
    const rowsN = p.mode === "elementary" ? H1 : LH;
    const cell = Math.max(1, Math.min(main.w / cols, (main.h - 4) / rowsN));
    const rect = { x: main.x + (main.w - cell * cols) / 2, y: main.y + 2, w: cell * cols, h: cell * rowsN };
    cellRect.current = rect;
    const off = document.createElement("canvas");
    off.width = cols;
    off.height = rowsN;
    const octx = off.getContext("2d");
    if (octx) {
      const img = octx.createImageData(cols, rowsN);
      const on = hexToRgb(c.fg);
      const offc = hexToRgb(c.surface);
      const put = (k: number, v: number) => {
        const col = v ? on : offc;
        img.data[4 * k] = col[0];
        img.data[4 * k + 1] = col[1];
        img.data[4 * k + 2] = col[2];
        img.data[4 * k + 3] = 255;
      };
      if (p.mode === "elementary") {
        const start = Math.max(0, S.rows.length - rowsN);
        for (let r = 0; r < rowsN; r++) {
          const row = S.rows[start + r];
          for (let i = 0; i < cols; i++) put(r * cols + i, row ? row[i] : 0);
        }
      } else for (let k = 0; k < S.grid.length; k++) put(k, S.grid[k]);
      octx.putImageData(img, 0, 0);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, rect.x, rect.y, rect.w, rect.h);
      ctx.restore();
    }
    ctx.strokeStyle = c.borderStrong;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    const ax = new Axes(popArea, { x: [Math.max(0, S.gen - 500), Math.max(50, S.gen)], y: [0, Math.max(5, ...S.pop.slice(-500)) * 1.15], title: "Population (live cells)", xLabel: "generation", yTicks: 2 }, { l: 46, r: 10, t: 16, b: 26 });
    ax.draw(ctx, c);
    const tail = S.pop.slice(-500);
    polyline(ctx, ax, tail.map((_, i) => S.gen - tail.length + 1 + i), tail, c.accent, 1.5);
  });

  const reset = useCallback(
    (p: Params) => {
      paramsRef.current = p;
      sim.current = initSim(p);
      redraw();
      publish({ gen: 0, pop: sim.current.pop[0] }, true);
    },
    [redraw, publish],
  );

  const advance = (gens: number) => {
    const S = ensure();
    const p = paramsRef.current;
    for (let k = 0; k < gens; k++) {
      if (p.mode === "elementary") {
        const next = elementaryStep(S.rows[S.rows.length - 1], p.rule, true);
        S.rows.push(next);
        if (S.rows.length > H1 * 2) S.rows.splice(0, S.rows.length - H1);
        S.pop.push(population(next));
      } else {
        S.grid = lifeStep(S.grid, LW, LH);
        S.pop.push(population(S.grid));
      }
      S.gen++;
    }
    if (S.pop.length > 2000) S.pop.splice(0, S.pop.length - 1000);
    redraw();
    publish({ gen: S.gen, pop: S.pop[S.pop.length - 1] });
  };

  useAnimationLoop(running, ({ reduced, dt }) => {
    if (reduced) {
      advance(Math.max(1, Math.round(params.speed / 4)));
      return;
    }
    acc.current += dt * params.speed;
    const n = Math.floor(acc.current);
    if (n > 0) {
      acc.current -= n;
      advance(Math.min(n, 50));
    }
  });

  const update = (patch: Partial<Params>) => {
    const next = { ...params, ...patch };
    setParams(next);
    if ("speed" in patch) paramsRef.current = next;
    else reset(next);
  };

  const toggleCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (paramsRef.current.mode !== "life") return;
    const b = e.currentTarget.getBoundingClientRect();
    const r = cellRect.current;
    const i = Math.floor(((e.clientX - b.left - r.x) / r.w) * LW);
    const j = Math.floor(((e.clientY - b.top - r.y) / r.h) * LH);
    if (i < 0 || j < 0 || i >= LW || j >= LH) return;
    const S = ensure();
    S.grid[j * LW + i] ^= 1;
    S.pop[S.pop.length - 1] = population(S.grid);
    redraw();
    publish({ gen: S.gen, pop: S.pop[S.pop.length - 1] }, true);
  };

  const table = ruleTable(params.rule);
  return (
    <DemoShell
      visual={
        <LabCanvas
          canvasRef={canvasRef}
          aspect="aspect-[4/5] sm:aspect-[16/11]"
          onPointerDown={params.mode === "life" ? toggleCell : undefined}
          label={
            params.mode === "elementary"
              ? `Space-time diagram of elementary cellular automaton rule ${params.rule}, ${W1} cells wide with periodic boundaries; each row is one generation, time flows downward. Generation ${m.gen}, ${m.pop} live cells.`
              : `Conway's Game of Life on a ${LW} by ${LH} torus, generation ${m.gen}, ${m.pop} live cells. Click cells to toggle them.`
          }
        />
      }
      controls={
        <>
          <PlaybackControls running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1)} onReset={() => { setRunning(false); reset(params); }} />
          <SelectControl<Mode> label="Automaton" value={params.mode} options={[{ value: "elementary", label: "Elementary (1D, Wolfram rules)" }, { value: "life", label: "Game of Life (2D torus)" }]} onChange={(mode) => update({ mode })} />
          {params.mode === "elementary" ? (
            <>
              <RangeControl label="Wolfram rule" value={params.rule} min={0} max={255} onChange={(rule) => update({ rule })} />
              <div className="flex flex-wrap gap-1.5" aria-label="Notable rules" role="group">
                {[30, 90, 110, 184, 150, 45].map((r) => (
                  <button key={r} type="button" onClick={() => update({ rule: r })} className="rounded-md border border-border px-2 py-0.5 font-mono text-xs text-fg-muted hover:bg-surface-2 aria-pressed:bg-accent-soft aria-pressed:text-accent" aria-pressed={params.rule === r}>
                    {r}
                  </button>
                ))}
              </div>
              <figure>
                <figcaption className="mb-1 text-xs font-medium text-fg-muted">Rule table (neighbourhood → new state)</figcaption>
                <ol className="grid grid-cols-4 gap-1 font-mono text-[11px]">
                  {[7, 6, 5, 4, 3, 2, 1, 0].map((nb) => (
                    <li key={nb} className="rounded border border-border px-1 py-0.5 text-center text-fg-muted">
                      {nb.toString(2).padStart(3, "0")}→<span className={table[nb] ? "font-bold text-accent" : ""}>{table[nb]}</span>
                    </li>
                  ))}
                </ol>
              </figure>
              <SelectControl<Init1> label="Initial row" value={params.init1} options={[{ value: "single", label: "Single live cell" }, { value: "random", label: "Random" }]} onChange={(init1) => update({ init1 })} />
            </>
          ) : (
            <SelectControl label="Pattern" value={params.pattern} options={[...Object.entries(LIFE_PATTERNS).map(([value, v]) => ({ value, label: v.label })), { value: "random", label: "Random soup" }]} onChange={(pattern) => update({ pattern })} />
          )}
          {(params.mode === "elementary" ? params.init1 === "random" : params.pattern === "random") && (
            <>
              <RangeControl label="Initial density" value={params.density} min={0.05} max={0.95} step={0.05} onChange={(density) => update({ density })} format={(v) => v.toFixed(2)} />
              <NumberControl label="Seed" value={params.seed} min={0} onChange={(seed) => update({ seed })} />
            </>
          )}
          <RangeControl label="Generations per second" value={params.speed} min={1} max={60} onChange={(speed) => update({ speed })} />
        </>
      }
      metrics={
        <MetricsPanel
          announce={!running}
          items={[
            { label: "Generation", value: fmtInt(m.gen) },
            { label: "Live cells", value: fmtInt(m.pop) },
            { label: "Density", value: (m.pop / (params.mode === "elementary" ? W1 : LW * LH)).toFixed(3) },
            ...(params.mode === "elementary" ? [{ label: "Rule (binary)", value: params.rule.toString(2).padStart(8, "0") }] : [{ label: "Rule", value: "B3/S23" }]),
          ]}
        />
      }
    />
  );
}

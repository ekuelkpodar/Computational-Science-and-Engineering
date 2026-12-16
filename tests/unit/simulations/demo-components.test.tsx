/**
 * Smoke tests: every Interactive Lab component renders, exposes accessible controls, and can be
 * stepped/started without throwing. A recording 2D-context stub lets the drawing code run in jsdom.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import RandomWalkDemo from "@/components/demonstrations/RandomWalkDemo";
import MonteCarloPiDemo from "@/components/demonstrations/MonteCarloPiDemo";
import LogisticMapDemo from "@/components/demonstrations/LogisticMapDemo";
import LorenzDemo from "@/components/demonstrations/LorenzDemo";
import DoublePendulumDemo from "@/components/demonstrations/DoublePendulumDemo";
import HeatDiffusionDemo from "@/components/demonstrations/HeatDiffusionDemo";
import NetworkCentralityDemo from "@/components/demonstrations/NetworkCentralityDemo";
import RandomGraphDemo from "@/components/demonstrations/RandomGraphDemo";
import PreferentialAttachmentDemo from "@/components/demonstrations/PreferentialAttachmentDemo";
import CellularAutomataDemo from "@/components/demonstrations/CellularAutomataDemo";
import QueueingDemo from "@/components/demonstrations/QueueingDemo";
import GradientDescentDemo from "@/components/demonstrations/GradientDescentDemo";

const DEMOS: [string, ComponentType][] = [
  ["random-walk", RandomWalkDemo],
  ["monte-carlo-pi", MonteCarloPiDemo],
  ["logistic-map", LogisticMapDemo],
  ["lorenz-attractor", LorenzDemo],
  ["double-pendulum", DoublePendulumDemo],
  ["heat-diffusion", HeatDiffusionDemo],
  ["network-centrality", NetworkCentralityDemo],
  ["random-graph", RandomGraphDemo],
  ["preferential-attachment", PreferentialAttachmentDemo],
  ["cellular-automata", CellularAutomataDemo],
  ["queueing-simulation", QueueingDemo],
  ["gradient-descent", GradientDescentDemo],
];

let drawCalls = 0;
function fakeContext(): CanvasRenderingContext2D {
  const target: Record<string, unknown> = {
    measureText: (s: string) => ({ width: s.length * 6 }),
    createImageData: (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (_x: number, _y: number, w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
  };
  return new Proxy(target, {
    get(t, k: string) {
      if (k in t) return t[k];
      return (..._args: unknown[]) => {
        drawCalls++;
      };
    },
    set(t, k: string, v) {
      t[k] = v;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
}

const restore: (() => void)[] = [];
beforeAll(() => {
  const proto = HTMLCanvasElement.prototype as unknown as { getContext: unknown };
  const orig = proto.getContext;
  proto.getContext = function () {
    return fakeContext();
  };
  restore.push(() => (proto.getContext = orig));
  for (const prop of ["clientWidth", "clientHeight"] as const) {
    const desc = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop) ?? Object.getOwnPropertyDescriptor(Element.prototype, prop);
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: () => (prop === "clientWidth" ? 800 : 500) });
    restore.push(() => (desc ? Object.defineProperty(HTMLElement.prototype, prop, desc) : delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop]));
  }
});
afterAll(() => restore.forEach((f) => f()));

describe("Interactive Lab components", () => {
  it.each(DEMOS)("%s renders, steps, starts and pauses", async (_slug, Demo) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    try {
      drawCalls = 0;
      const { unmount } = render(<Demo />);
      const canvas = screen.getByRole("img");
      expect(canvas.getAttribute("aria-label")?.length).toBeGreaterThan(20);
      expect(screen.queryAllByRole("slider").length + screen.queryAllByRole("combobox").length).toBeGreaterThan(0);
      for (const slider of screen.queryAllByRole("slider")) expect(slider).toHaveAccessibleName();
      expect(drawCalls).toBeGreaterThan(0);
      const step = screen.queryByRole("button", { name: /step/i });
      if (step) await act(async () => fireEvent.click(step));
      const metrics = () => screen.getAllByRole("region").map((r) => r.textContent).join("|");
      const before = metrics();
      const start = screen.getByRole("button", { name: /^(start|animate algorithm|grow)/i });
      await act(async () => fireEvent.click(start));
      for (let i = 0; i < 10; i++)
        await act(async () => {
          vi.advanceTimersByTime(100);
        });
      // the animation loop must actually advance the simulation
      expect(metrics()).not.toBe(before);
      expect(screen.getByRole("button", { name: /pause/i })).toBeInTheDocument();
      await act(async () => fireEvent.click(screen.getByRole("button", { name: /pause/i })));
      await act(async () => fireEvent.click(screen.getByRole("button", { name: /reset/i })));
      // change every select to its last option to exercise parameter paths
      for (const sel of screen.queryAllByRole("combobox") as HTMLSelectElement[]) {
        const last = sel.options[sel.options.length - 1].value;
        await act(async () => fireEvent.change(sel, { target: { value: last } }));
      }
      const step2 = screen.queryByRole("button", { name: /step/i });
      if (step2) await act(async () => fireEvent.click(step2));
      await act(async () => {
        vi.advanceTimersByTime(2000);
      });
      unmount();
    } finally {
      vi.useRealTimers();
      cleanup();
    }
  });
});

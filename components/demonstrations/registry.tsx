"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

/** Placeholder shown while a demonstration's code chunk loads (client-only, no SSR). */
function DemoSkeleton() {
  return (
    <div role="status" aria-label="Loading interactive demonstration" className="grid animate-pulse gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="aspect-[16/10] rounded-xl border border-border bg-surface-2" />
      <div className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <div className="h-8 w-40 rounded-lg bg-surface-2" />
        <div className="h-4 rounded bg-surface-2" />
        <div className="h-4 rounded bg-surface-2" />
        <div className="h-4 w-2/3 rounded bg-surface-2" />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** Slug (matching DEMOS in lib/simulations/demos.ts) → lazily loaded demonstration component.
 * next/dynamic requires literal options objects, hence the repetition. */
export const DEMO_COMPONENTS: Record<string, ComponentType> = {
  "random-walk": dynamic(() => import("./RandomWalkDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "monte-carlo-pi": dynamic(() => import("./MonteCarloPiDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "logistic-map": dynamic(() => import("./LogisticMapDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "lorenz-attractor": dynamic(() => import("./LorenzDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "double-pendulum": dynamic(() => import("./DoublePendulumDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "heat-diffusion": dynamic(() => import("./HeatDiffusionDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "network-centrality": dynamic(() => import("./NetworkCentralityDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "random-graph": dynamic(() => import("./RandomGraphDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "preferential-attachment": dynamic(() => import("./PreferentialAttachmentDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "cellular-automata": dynamic(() => import("./CellularAutomataDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "queueing-simulation": dynamic(() => import("./QueueingDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
  "gradient-descent": dynamic(() => import("./GradientDescentDemo"), { ssr: false, loading: () => <DemoSkeleton /> }),
};

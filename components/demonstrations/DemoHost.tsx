"use client";
import { DEMO_COMPONENTS } from "./registry";
/** Client-side lookup of a lazily loaded demonstration component by slug. */
export function DemoHost({ slug }: { slug: string }) {
  const Cmp = DEMO_COMPONENTS[slug];
  if (!Cmp) return <p className="text-sm text-fg-subtle">This demonstration is not available.</p>;
  return <Cmp />;
}

"use client";
import Link from "next/link";
import { CheckCircle2, Circle, Download, RotateCcw, PlayCircle } from "lucide-react";
import { useUserStore, useHydrated } from "@/lib/store/user-store";
import { Button } from "@/components/ui/primitives";

type Step = { id: string; title: string; description: string; estimatedHours: number; links: { id: string; name: string; href: string }[] };

/** Ordered steps with local (no-login) progress tracking, resume and roadmap export. */
export function PathProgress({ pathId, title, steps }: { pathId: string; title: string; steps: Step[] }) {
  const hydrated = useHydrated();
  const progress = useUserStore((s) => s.progress[pathId]);
  const toggle = useUserStore((s) => s.toggleStep);
  const reset = useUserStore((s) => s.resetPath);
  const done = new Set(hydrated ? progress?.completed ?? [] : []);
  const total = steps.reduce((a, s) => a + s.estimatedHours, 0);
  const doneHours = steps.filter((s) => done.has(s.id)).reduce((a, s) => a + s.estimatedHours, 0);
  const pct = Math.round((done.size / steps.length) * 100);
  const nextStep = steps.find((s) => !done.has(s.id));
  const exportRoadmap = () => {
    const md = [`# ${title} — learning roadmap`, "", `Progress: ${done.size}/${steps.length} steps (${pct}%) · ${doneHours}/${total} hours`, "", ...steps.map((s, i) => `- [${done.has(s.id) ? "x" : " "}] ${i + 1}. ${s.title} (${s.estimatedHours} h)\n  ${s.description}`)].join("\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${pathId}-roadmap.md`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <div>
      <div className="mb-5 rounded-xl border border-border bg-surface p-4" data-testid="path-progress">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold">Your progress: <span data-testid="progress-count">{done.size}</span> of {steps.length} steps · {pct}%</p>
            <p className="text-xs text-fg-subtle">{doneHours} of {total} estimated hours · saved locally in this browser</p>
          </div>
          <div className="flex gap-2">
            {nextStep && <Button size="sm" variant="primary" onClick={() => document.getElementById(`step-${nextStep.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })}><PlayCircle className="h-3.5 w-3.5" />{done.size ? "Resume" : "Start"}</Button>}
            <Button size="sm" onClick={exportRoadmap}><Download className="h-3.5 w-3.5" />Export roadmap</Button>
            {done.size > 0 && <Button size="sm" variant="ghost" onClick={() => reset(pathId)}><RotateCcw className="h-3.5 w-3.5" />Reset</Button>}
          </div>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Path completion"><div className="h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      <ol className="relative space-y-3 border-l border-border pl-6">
        {steps.map((s, i) => {
          const isDone = done.has(s.id);
          return (
            <li key={s.id} id={`step-${s.id}`} className="relative scroll-mt-24">
              <span className={`absolute -left-[33px] top-4 flex h-5 w-5 items-center justify-center rounded-full border bg-bg text-[10px] font-mono ${isDone ? "border-accent text-accent" : "border-border-strong text-fg-subtle"}`}>{i + 1}</span>
              <div className={`rounded-xl border p-4 ${isDone ? "border-accent/40 bg-accent-soft/40" : "border-border bg-surface"}`}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold">{s.title}</h3>
                  <button type="button" onClick={() => toggle(pathId, s.id)} aria-pressed={isDone} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-2 py-1 text-xs hover:bg-surface-2" data-testid={`step-toggle-${s.id}`}>
                    {isDone ? <CheckCircle2 className="h-4 w-4 text-accent" /> : <Circle className="h-4 w-4" />}{isDone ? "Completed" : "Mark complete"}
                  </button>
                </div>
                <p className="mt-1 text-sm text-fg-muted">{s.description}</p>
                <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-fg-subtle"><span>~{s.estimatedHours} h</span>{s.links.map((l) => <Link key={l.id} href={l.href} className="rounded border border-border px-1.5 py-0.5 hover:border-accent hover:text-accent">{l.name}</Link>)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

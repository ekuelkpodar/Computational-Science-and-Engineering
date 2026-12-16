import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
export function Section({ title, children, className, id, description }: { title: ReactNode; children: ReactNode; className?: string; id?: string; description?: ReactNode }) {
  return (
    <section className={cn("space-y-3", className)} aria-labelledby={id ? `${id}-h` : undefined} id={id}>
      <h3 id={id ? `${id}-h` : undefined} className="text-sm font-semibold uppercase tracking-wider text-fg-subtle">{title}</h3>
      {description && <p className="text-sm text-fg-muted">{description}</p>}
      {children}
    </section>
  );
}
export function FlowDiagram({ steps }: { steps: { label: string; text: string }[] }) {
  return (
    <ol className="grid gap-2 md:grid-cols-4" aria-label="How it works">
      {steps.map((s, i) => (
        <li key={s.label} className="relative rounded-xl border border-border bg-surface p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-accent">{i + 1}. {s.label}</span>
          <p className="mt-1.5 text-sm text-fg-muted">{s.text}</p>
          {i < steps.length - 1 && <span aria-hidden className="absolute -right-2 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 rotate-45 border-r border-t border-border-strong bg-surface md:block" />}
        </li>
      ))}
    </ol>
  );
}
export function CardGrid({ items, tone = "default" }: { items: string[]; tone?: "default" | "problem" }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((t) => (
        <li key={t} className={cn("rounded-lg border p-3 text-sm", tone === "problem" ? "border-rose-200 bg-rose-50/50 text-fg dark:border-rose-900/60 dark:bg-rose-950/20" : "border-border bg-surface text-fg")}>{t}</li>
      ))}
    </ul>
  );
}

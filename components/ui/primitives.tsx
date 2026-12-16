import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Minimal, accessible UI primitives in the spirit of shadcn/ui (owned source, no runtime dependency). */
export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-xl border border-border bg-surface", className)} {...p} />;
}
export function Badge({ className, tone = "default", ...p }: ComponentProps<"span"> & { tone?: "default" | "accent" | "success" | "warning" | "danger" | "muted" }) {
  const tones = {
    default: "border-border bg-surface-2 text-fg-muted",
    accent: "border-transparent bg-accent-soft text-accent",
    success: "border-transparent bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300",
    warning: "border-transparent bg-amber-50 text-amber-900 dark:bg-amber-950/50 dark:text-amber-300",
    danger: "border-transparent bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300",
    muted: "border-transparent bg-bg-subtle text-fg-subtle",
  } as const;
  return <span className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium whitespace-nowrap", tones[tone], className)} {...p} />;
}
const btn = {
  primary: "bg-accent text-accent-fg hover:opacity-90",
  secondary: "border border-border bg-surface hover:bg-surface-2 text-fg",
  ghost: "hover:bg-surface-2 text-fg-muted hover:text-fg",
} as const;
export function Button({ className, variant = "secondary", size = "md", ...p }: ComponentProps<"button"> & { variant?: keyof typeof btn; size?: "sm" | "md" }) {
  return (
    <button
      className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none", size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm", btn[variant], className)}
      {...p}
    />
  );
}
export function ButtonLink({ className, variant = "secondary", size = "md", ...p }: ComponentProps<typeof Link> & { variant?: keyof typeof btn; size?: "sm" | "md" }) {
  return <Link className={cn("inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors", size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm", btn[variant], className)} {...p} />;
}
export function SectionHeading({ title, description, action, id, as: As = "h2" }: { title: ReactNode; description?: ReactNode; action?: ReactNode; id?: string; as?: "h2" | "h3" }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <As id={id} className={cn("font-serif font-semibold tracking-tight text-fg", As === "h2" ? "text-2xl" : "text-lg")}>{title}</As>
        {description && <p className="mt-1 max-w-3xl text-sm text-fg-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function PageHeader({ eyebrow, title, description, children }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-border bg-bg-subtle/60 bg-grid">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {eyebrow && <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-accent">{eyebrow}</div>}
        <h1 className="font-serif text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{title}</h1>
        {description && <p className="mt-3 max-w-3xl text-base text-fg-muted">{description}</p>}
        {children && <div className="mt-5">{children}</div>}
      </div>
    </header>
  );
}
export function Container({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("mx-auto max-w-7xl px-4 sm:px-6 lg:px-8", className)} {...p} />;
}
export function List({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={cn("space-y-1.5 text-sm text-fg-muted", className)}>
      {items.map((it, i) => (
        <li key={i} className="flex gap-2"><span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-fg-subtle" /><span>{it}</span></li>
      ))}
    </ul>
  );
}
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border-strong p-8 text-center">
      <p className="font-medium text-fg">{title}</p>
      {children && <div className="mt-2 text-sm text-fg-muted">{children}</div>}
    </div>
  );
}

import Link from "next/link";
import type { EntityRef } from "@/lib/repository/types";
import { cn } from "@/lib/utils";

const TYPE_DOT: Record<string, string> = {
  discipline: "bg-blue-500", concept: "bg-sky-400", method: "bg-violet-500", algorithm: "bg-violet-300", math: "bg-indigo-500", industry: "bg-amber-500",
  tool: "bg-teal-500", problem: "bg-rose-500", project: "bg-emerald-500", category: "bg-slate-500", principle: "bg-fuchsia-500", engine: "bg-slate-400",
  dataset: "bg-lime-500", application: "bg-orange-400", path: "bg-cyan-500",
};
export function EntityChips({ items, className, max }: { items: EntityRef[]; className?: string; max?: number }) {
  const shown = max ? items.slice(0, max) : items;
  if (!items.length) return <p className="text-sm text-fg-subtle">None recorded yet.</p>;
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map((r) => (
        <li key={r.id}>
          <Link href={r.href} title={r.summary} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-xs text-fg hover:border-accent hover:text-accent">
            <span aria-hidden className={cn("h-1.5 w-1.5 rounded-full", TYPE_DOT[r.type] ?? "bg-slate-400")} />{r.name}
          </Link>
        </li>
      ))}
      {max && items.length > max && <li className="self-center text-xs text-fg-subtle">+{items.length - max} more</li>}
    </ul>
  );
}
export function EntityList({ items, empty = "None recorded yet." }: { items: EntityRef[]; empty?: string }) {
  if (!items.length) return <p className="text-sm text-fg-subtle">{empty}</p>;
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={r.href} className="block px-4 py-3 hover:bg-surface-2">
            <span className="text-sm font-medium text-fg">{r.name}</span>
            {r.summary && <span className="mt-0.5 line-clamp-2 block text-xs text-fg-muted">{r.summary}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

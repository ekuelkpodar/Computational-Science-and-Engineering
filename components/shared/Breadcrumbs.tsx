import Link from "next/link";
import { ChevronRight } from "lucide-react";
export function Breadcrumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-xs text-fg-subtle">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3 w-3" aria-hidden />}
            {it.href ? <Link href={it.href} className="hover:text-fg">{it.label}</Link> : <span aria-current="page" className="text-fg-muted">{it.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

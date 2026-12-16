"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState, useEffect, Suspense } from "react";
import { Search, X } from "lucide-react";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";

import type { DirItem, Facet } from "./facets";
export type { DirItem, Facet } from "./facets";

/**
 * Generic searchable, filterable, paginated directory. All filter state lives in the URL
 * (?q=…&group=…&page=…) so every filtered view is shareable and works with browser navigation.
 */
function DirectoryInner({ items, facets, sorts = [], pageSize = 48, placeholder = "Filter…", testId = "directory" }: { items: DirItem[]; facets: Facet[]; sorts?: { key: string; label: string }[]; pageSize?: number; placeholder?: string; testId?: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const urlQ = sp.get("q") ?? "";
  const [q, setQ] = useState(urlQ);
  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  if (urlQ !== prevUrlQ) { setPrevUrlQ(urlQ); setQ(urlQ); } // sync when the URL changes (back/forward)
  const set = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) next.set(k, v); else next.delete(k); }
    if (!("page" in patch)) next.delete("page");
    router.replace(`${pathname}${next.toString() ? `?${next}` : ""}`, { scroll: false });
  };
  useEffect(() => {
    const t = setTimeout(() => { if ((sp.get("q") ?? "") !== q) set({ q: q || undefined }); }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  const active = Object.fromEntries(facets.map((f) => [f.key, sp.get(f.key) ?? ""]));
  const sort = sp.get("sort") ?? sorts[0]?.key ?? "name";
  const filtered = useMemo(() => {
    const terms = (sp.get("q") ?? "").toLowerCase().split(/\s+/).filter(Boolean);
    let out = items.filter((it) => {
      for (const f of facets) {
        const want = active[f.key];
        if (!want) continue;
        const v = it.facets[f.key];
        if (Array.isArray(v) ? !v.includes(want) : v !== want) return false;
      }
      if (!terms.length) return true;
      const hay = `${it.name} ${it.summary} ${it.meta ?? ""} ${(it.badges ?? []).join(" ")}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
    out = [...out].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      const av = a.sortKeys?.[sort] ?? 0, bv = b.sortKeys?.[sort] ?? 0;
      return typeof av === "number" && typeof bv === "number" ? bv - av : String(av).localeCompare(String(bv));
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sp, sort]);
  const page = Math.max(1, Number(sp.get("page") ?? 1));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const shown = filtered.slice((page - 1) * pageSize, page * pageSize);
  const anyFilter = facets.some((f) => active[f.key]) || sp.get("q");

  return (
    <div data-testid={testId}>
      <div className="mb-4 grid gap-2 md:grid-cols-[minmax(0,2fr)_repeat(auto-fit,minmax(10rem,1fr))]">
        <label className="relative block">
          <span className="sr-only">Filter by text</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="h-10 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-sm outline-none focus:border-accent" data-testid={`${testId}-filter`} />
        </label>
        {facets.map((f) => (
          <label key={f.key} className="block">
            <span className="sr-only">{f.label}</span>
            <select value={active[f.key]} onChange={(e) => set({ [f.key]: e.target.value || undefined })} className="h-10 w-full rounded-lg border border-border bg-surface px-2 text-sm" aria-label={f.label} data-testid={`${testId}-facet-${f.key}`}>
              <option value="">{f.label}: all</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}{o.count !== undefined ? ` (${o.count})` : ""}</option>)}
            </select>
          </label>
        ))}
        {sorts.length > 1 && (
          <label className="block"><span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => set({ sort: e.target.value })} className="h-10 w-full rounded-lg border border-border bg-surface px-2 text-sm" aria-label="Sort order">
              {sorts.map((s) => <option key={s.key} value={s.key}>Sort: {s.label}</option>)}
            </select>
          </label>
        )}
      </div>
      <div className="mb-3 flex items-center justify-between text-sm text-fg-muted">
        <p aria-live="polite"><span data-testid={`${testId}-count`}>{filtered.length.toLocaleString("en-US")}</span> of {items.length.toLocaleString("en-US")} shown</p>
        {anyFilter && <Button size="sm" variant="ghost" onClick={() => { setQ(""); router.replace(pathname, { scroll: false }); }}><X className="h-3.5 w-3.5" />Clear filters</Button>}
      </div>
      {shown.length === 0 ? (
        <EmptyState title="Nothing matches these filters">Try removing a filter, using a broader term, or searching the whole atlas with Ctrl/⌘ K.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((it) => (
            <li key={it.id}>
              <Link href={it.href} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 transition hover:border-accent">
                <span className="text-sm font-semibold text-fg">{it.name}</span>
                {it.meta && <span className="mt-0.5 text-xs text-fg-subtle">{it.meta}</span>}
                <span className="mt-1.5 line-clamp-3 text-sm text-fg-muted">{it.summary}</span>
                {it.badges && it.badges.length > 0 && <span className="mt-auto flex flex-wrap gap-1 pt-3">{it.badges.slice(0, 4).map((b) => <Badge key={b} tone="muted">{b}</Badge>)}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
          <Button size="sm" disabled={page <= 1} onClick={() => set({ page: String(page - 1) })}>Previous</Button>
          <span className="text-sm text-fg-muted">Page {page} of {pages}</span>
          <Button size="sm" disabled={page >= pages} onClick={() => set({ page: String(page + 1) })}>Next</Button>
        </nav>
      )}
    </div>
  );
}
export function Directory(props: Parameters<typeof DirectoryInner>[0]) {
  return <Suspense fallback={<p className="text-sm text-fg-subtle">Loading directory…</p>}><DirectoryInner {...props} /></Suspense>;
}

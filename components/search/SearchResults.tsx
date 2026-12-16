"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useSearchIndex } from "@/lib/search/client-index";
import { runSearch } from "@/lib/search/engine";
import { TYPE_LABELS } from "@/lib/content/links";
import { useUserStore } from "@/lib/store/user-store";
import { Highlight } from "./Highlight";
import { Badge, EmptyState } from "@/components/ui/primitives";

type Opt = { id: string; name: string };
const TYPES = ["discipline", "concept", "category", "method", "algorithm", "math", "industry", "application", "problem", "tool", "project", "path", "principle", "dataset", "group"];
const DIFFS = ["beginner", "intermediate", "advanced", "research"];

export function SearchResults({ groups, methods, industries }: { groups: Opt[]; methods: Opt[]; industries: Opt[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { index, error } = useSearchIndex();
  const addRecent = useUserStore((s) => s.addRecentSearch);
  const q = sp.get("q") ?? "";
  const [draft, setDraft] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) { setPrevQ(q); setDraft(q); }
  const type = sp.get("type") ?? "";
  const g = sp.get("g") ?? "";
  const d = sp.get("d") ?? "";
  const m = sp.get("m") ?? "";
  const i = sp.get("i") ?? "";

  const set = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v); else p.delete(k);
    router.replace(`${pathname}?${p.toString()}`, { scroll: false });
  };
  const all = useMemo(() => (index && q.trim() ? runSearch(index.ms, q, { limit: 400, facets: { g: g || undefined, d: d || undefined, m: m || undefined, i: i || undefined } }) : []), [index, q, g, d, m, i]);
  const counts = useMemo(() => { const c: Record<string, number> = {}; for (const h of all) c[h.t] = (c[h.t] ?? 0) + 1; return c; }, [all]);
  const hits = type ? all.filter((h) => h.t === type) : all;
  const sel = "h-9 rounded-lg border border-border bg-surface px-2 text-sm";

  return (
    <div>
      <form role="search" onSubmit={(e) => { e.preventDefault(); set("q", draft.trim()); if (draft.trim()) addRecent(draft.trim()); }} className="flex gap-2">
        <label htmlFor="search-q" className="sr-only">Search query</label>
        <div className="relative flex-1">
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" />
          <input id="search-q" data-testid="search-page-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search disciplines, methods, industries, tools or problems..." className="h-11 w-full rounded-lg border border-border bg-surface pl-9 pr-3 text-base" />
        </div>
        <button className="h-11 rounded-lg bg-accent px-4 text-sm font-medium text-accent-fg">Search</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2" aria-label="Facets">
        <select aria-label="Scientific group" className={sel} value={g} onChange={(e) => set("g", e.target.value)}><option value="">All groups</option>{groups.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        <select aria-label="Difficulty" className={sel} value={d} onChange={(e) => set("d", e.target.value)}><option value="">Any difficulty</option>{DIFFS.map((o) => <option key={o} value={o}>{o}</option>)}</select>
        <select aria-label="Method" className={sel} value={m} onChange={(e) => set("m", e.target.value)}><option value="">Any method</option>{methods.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
        <select aria-label="Industry" className={sel} value={i} onChange={(e) => set("i", e.target.value)}><option value="">Any industry</option>{industries.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
      </div>
      {q && (
        <div className="mt-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Result type">
          <button role="tab" aria-selected={!type} onClick={() => set("type", "")} className={`rounded-full border px-3 py-1 text-xs ${!type ? "border-accent bg-accent-soft text-accent" : "border-border"}`}>All ({all.length})</button>
          {TYPES.filter((t) => counts[t]).map((t) => (
            <button key={t} role="tab" aria-selected={type === t} onClick={() => set("type", t)} className={`rounded-full border px-3 py-1 text-xs ${type === t ? "border-accent bg-accent-soft text-accent" : "border-border"}`}>{TYPE_LABELS[t] ?? t} ({counts[t]})</button>
          ))}
        </div>
      )}
      <div className="mt-6" aria-live="polite">
        {error && <EmptyState title="Search index unavailable">{error}</EmptyState>}
        {!error && !index && q && <p className="text-fg-subtle">Building index…</p>}
        {!q && <EmptyState title="Type a query to begin">Try “CFD”, “agent based”, “traffic congestion”, “Navier-Stokes” or “drug discovery”.</EmptyState>}
        {index && q && !hits.length && <EmptyState title={`No results for “${q}”`}>Check the spelling, remove a filter, or try a broader term.</EmptyState>}
        <ol className="space-y-2" data-testid="search-results">
          {hits.slice(0, 100).map((h) => (
            <li key={h.id}>
              <Link href={h.u} className="block rounded-xl border border-border bg-surface p-4 hover:border-accent">
                <div className="flex items-center gap-2"><Badge>{TYPE_LABELS[h.t] ?? h.t}</Badge><span className="font-medium text-fg"><Highlight text={h.n} terms={h.terms} /></span></div>
                <p className="mt-1 text-sm text-fg-muted"><Highlight text={h.s} terms={h.terms} /></p>
              </Link>
            </li>
          ))}
        </ol>
        {hits.length > 100 && <p className="mt-3 text-sm text-fg-subtle">Showing the first 100 of {hits.length}. Narrow your query or add a filter.</p>}
      </div>
    </div>
  );
}

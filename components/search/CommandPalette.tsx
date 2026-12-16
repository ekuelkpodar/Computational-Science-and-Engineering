"use client";
import { useRouter } from "next/navigation";
import { Search, CornerDownLeft, Clock, X, Loader2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchIndex } from "@/lib/search/client-index";
import { runSearch, type Hit } from "@/lib/search/engine";
import { TYPE_LABELS } from "@/lib/content/links";
import { useUserStore, useHydrated } from "@/lib/store/user-store";
import { Highlight } from "./Highlight";

const SUGGESTIONS = ["How do I optimize truck deliveries?", "Predict stock market volatility", "Understand how information spreads", "Simulate airflow", "Discover equations from data", "CFD"];

export function SearchTrigger({ variant = "header" }: { variant?: "header" | "hero" }) {
  const open = () => window.dispatchEvent(new CustomEvent("atlas:open-search"));
  if (variant === "hero")
    return (
      <button type="button" onClick={open} data-testid="hero-search" aria-keyshortcuts="Control+K Meta+K" className="group flex w-full items-center gap-3 rounded-xl border border-border-strong bg-surface px-4 py-3.5 text-left shadow-sm transition hover:border-accent">
        <Search className="h-5 w-5 text-fg-subtle" aria-hidden />
        <span className="flex-1 text-fg-muted">Search disciplines, methods, industries, tools or problems...</span>
        <kbd aria-hidden className="hidden rounded border border-border bg-surface-2 px-1.5 py-0.5 font-mono text-xs text-fg-muted sm:inline">⌘K</kbd>
      </button>
    );
  return (
    <button type="button" onClick={open} data-testid="search-button" aria-keyshortcuts="Control+K Meta+K" title="Search the atlas (Ctrl+K / ⌘K)" className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 text-sm text-fg-muted hover:border-border-strong">
      <Search className="h-4 w-4" aria-hidden /><span className="sr-only md:not-sr-only">Search</span>
      <kbd aria-hidden className="hidden rounded border border-border px-1 font-mono text-[10px] md:inline">⌘K</kbd>
    </button>
  );
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const restore = useRef<HTMLElement | null>(null);
  const { index, error } = useSearchIndex(open);
  const hydrated = useHydrated();
  const recent = useUserStore((s) => s.recentSearches);
  const addRecent = useUserStore((s) => s.addRecentSearch);
  const clearRecent = useUserStore((s) => s.clearRecentSearches);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("atlas:open-search", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("atlas:open-search", onOpen); };
  }, []);
  useEffect(() => {
    if (open) { restore.current = document.activeElement as HTMLElement; setTimeout(() => input.current?.focus(), 0); }
    else restore.current?.focus?.();
  }, [open]);

  const hits: Hit[] = useMemo(() => (index && q.trim().length > 1 ? runSearch(index.ms, q, { limit: 40 }) : []), [index, q]);
  const grouped = useMemo(() => {
    const g = new Map<string, Hit[]>();
    for (const h of hits) { if (!g.has(h.t)) g.set(h.t, []); if (g.get(h.t)!.length < 6) g.get(h.t)!.push(h); }
    return [...g.entries()];
  }, [hits]);
  const flat = grouped.flatMap(([, hs]) => hs);
  const [prevQ, setPrevQ] = useState(q);
  if (q !== prevQ) { setPrevQ(q); setActive(0); }

  const go = useCallback((href: string, query?: string) => {
    if (query) addRecent(query);
    setOpen(false); setQ("");
    router.push(href);
  }, [router, addRecent]);

  if (!open) return null;
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (flat[active]) go(flat[active].u, q.trim());
      else if (q.trim()) go(`/search?q=${encodeURIComponent(q.trim())}`, q.trim());
    } else if (e.key === "Tab") {
      // keep focus inside the dialog
      e.preventDefault(); input.current?.focus();
    }
  };
  let i = -1;
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search the atlas">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl" onKeyDown={onKeyDown}>
        <div className="flex items-center gap-3 border-b border-border px-4">
          <Search className="h-5 w-5 text-fg-subtle" aria-hidden />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search disciplines, methods, industries, tools or problems..." aria-label="Search query"
            role="combobox" aria-expanded={flat.length > 0} aria-controls="palette-results" aria-activedescendant={flat[active] ? `opt-${flat[active].id}` : undefined}
            className="h-14 flex-1 bg-transparent text-base outline-none placeholder:text-fg-subtle" data-testid="palette-input" />
          {!index && !error && <Loader2 className="h-4 w-4 animate-spin text-fg-subtle" aria-label="Loading index" />}
          <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className="rounded p-1 text-fg-subtle hover:bg-surface-2"><X className="h-4 w-4" /></button>
        </div>
        <div id="palette-results" role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {error && <p className="p-4 text-sm text-rose-600">Search index could not be loaded: {error}</p>}
          {q.trim().length <= 1 && (
            <div className="p-2">
              {hydrated && recent.length > 0 && (
                <div className="mb-3">
                  <div className="mb-1 flex items-center justify-between px-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Recent searches <button className="normal-case tracking-normal hover:text-fg" onClick={clearRecent}>Clear</button></div>
                  {recent.map((r) => (
                    <button key={r} type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-surface-2" onClick={() => setQ(r)}><Clock className="h-3.5 w-3.5 text-fg-subtle" />{r}</button>
                  ))}
                </div>
              )}
              <div className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Try</div>
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" className="block w-full rounded-lg px-2 py-1.5 text-left text-sm text-fg-muted hover:bg-surface-2" onClick={() => setQ(s)}>{s}</button>
              ))}
            </div>
          )}
          {q.trim().length > 1 && index && flat.length === 0 && (
            <div className="p-6 text-center text-sm text-fg-muted">
              No matches for “{q}”. Try a broader term, a method (e.g. “optimization”), or describe the problem in the <button className="text-accent underline" onClick={() => go(`/problems?q=${encodeURIComponent(q)}`, q)}>problem finder</button>.
            </div>
          )}
          {grouped.map(([type, hs]) => (
            <div key={type} className="mb-2">
              <div className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{TYPE_LABELS[type] ?? type}</div>
              {hs.map((h) => {
                i++;
                const idx = i;
                return (
                  <button key={h.id} id={`opt-${h.id}`} role="option" aria-selected={idx === active} type="button" onMouseEnter={() => setActive(idx)} onClick={() => go(h.u, q.trim())}
                    className={`flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left ${idx === active ? "bg-accent-soft" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-fg"><Highlight text={h.n} terms={h.terms} /></div>
                      <div className="line-clamp-1 text-xs text-fg-muted"><Highlight text={h.s} terms={h.terms} /></div>
                    </div>
                    {idx === active && <CornerDownLeft className="mt-1 h-3.5 w-3.5 text-fg-subtle" aria-hidden />}
                  </button>
                );
              })}
            </div>
          ))}
          {q.trim().length > 1 && flat.length > 0 && (
            <button type="button" onClick={() => go(`/search?q=${encodeURIComponent(q.trim())}`, q.trim())} className={`mt-1 w-full rounded-lg px-2 py-2 text-left text-sm text-accent ${active === flat.length ? "bg-accent-soft" : ""}`}>
              See all results and filters for “{q.trim()}” →
            </button>
          )}
        </div>
        <div className="flex gap-4 border-t border-border px-4 py-2 text-[11px] text-fg-subtle"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span><span className="ml-auto">Fuzzy · synonyms · acronyms</span></div>
      </div>
    </div>
  );
}

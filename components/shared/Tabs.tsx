"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Accessible tabs (WAI-ARIA pattern). Panels are server-rendered; the active tab is mirrored in the URL hash. */
export function Tabs({ tabs }: { tabs: { id: string; label: string; count?: number; content: ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  useEffect(() => {
    const h = window.location.hash.replace("#tab-", "");
    // The URL hash is only available in the browser, so the initial tab is restored after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (tabs.some((t) => t.id === h)) setActive(h);
  }, [tabs]);
  const select = (id: string, focus = false) => {
    setActive(id);
    history.replaceState(null, "", `#tab-${id}`);
    if (focus) refs.current[id]?.focus();
  };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    if (e.key === "ArrowRight") select(tabs[(i + 1) % n].id, true);
    else if (e.key === "ArrowLeft") select(tabs[(i - 1 + n) % n].id, true);
    else if (e.key === "Home") select(tabs[0].id, true);
    else if (e.key === "End") select(tabs[n - 1].id, true);
    else return;
    e.preventDefault();
  };
  return (
    <div>
      <div role="tablist" aria-label="Sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-border px-1">
        {tabs.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[t.id] = el; }} role="tab" id={`tab-${t.id}`} aria-selected={active === t.id} aria-controls={`panel-${t.id}`} tabIndex={active === t.id ? 0 : -1}
            onClick={() => select(t.id)} onKeyDown={(e) => onKey(e, i)}
            className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors ${active === t.id ? "border-accent text-accent" : "border-transparent text-fg-muted hover:text-fg"}`}>
            {t.label}{typeof t.count === "number" && <span className="ml-1.5 rounded bg-surface-2 px-1 text-[11px] text-fg-subtle">{t.count}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={active !== t.id} className="pt-6" tabIndex={0}>
          {t.content}
        </div>
      ))}
    </div>
  );
}

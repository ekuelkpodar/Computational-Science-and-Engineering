"use client";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ALL_NAV } from "./nav";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) { setPrevPath(pathname); setOpen(false); } // close on navigation
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    panel.current?.querySelector<HTMLElement>("a")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <>
      <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-fg-muted hover:bg-surface-2 xl:hidden" aria-label="Open navigation menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(true)} data-testid="mobile-nav-button">
        <Menu className="h-5 w-5" />
      </button>
      {open && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Site navigation">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div ref={panel} id="mobile-nav" className="absolute right-0 top-0 h-full w-80 max-w-[90vw] overflow-y-auto border-l border-border bg-surface p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-serif text-lg font-semibold">Navigate</span>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close navigation menu" className="inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-surface-2"><X className="h-5 w-5" /></button>
            </div>
            <nav aria-label="Mobile">
              <ul className="space-y-0.5">
                {ALL_NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className={`block rounded-lg px-3 py-2 hover:bg-surface-2 ${pathname === n.href ? "bg-accent-soft text-accent" : ""}`}>
                      <span className="block text-sm font-medium">{n.label}</span>
                      <span className="block text-xs text-fg-subtle">{n.desc}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}

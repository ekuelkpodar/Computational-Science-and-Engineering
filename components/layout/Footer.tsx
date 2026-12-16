import Link from "next/link";
import { STATIC_SITE, withBase } from "@/lib/base-path";
import { ALL_NAV } from "./nav";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-bg-subtle">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_2fr] lg:px-8">
        <div>
          <p className="font-serif text-lg font-semibold">CSE Atlas</p>
          <p className="mt-2 max-w-sm text-sm text-fg-muted">An open, structured atlas of computational science and engineering — the educational and knowledge-representation layer of a broader computational intelligence ecosystem.</p>
          <p className="mt-3 text-xs text-fg-subtle">Content is original educational writing and is marked with its review status. Unreviewed records are labeled <em>pending review</em>. Not professional, medical, legal or financial advice.</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm sm:grid-cols-3">
          {ALL_NAV.map((n) => <Link key={n.href} href={n.href} className="text-fg-muted hover:text-fg">{n.label}</Link>)}
          {STATIC_SITE ? <a href={withBase("/data/exports/cse-atlas.json")} className="text-fg-muted hover:text-fg">Download data</a> : <Link href="/api/v1" className="text-fg-muted hover:text-fg">API (v1)</Link>}
          <Link href="/engines" className="text-fg-muted hover:text-fg">Computational engines</Link>
        </nav>
      </div>
    </footer>
  );
}

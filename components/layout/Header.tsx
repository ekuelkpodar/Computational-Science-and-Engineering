import Link from "next/link";
import { PRIMARY_NAV, ALL_NAV } from "./nav";
import { ThemeToggle } from "./ThemeToggle";
import { MobileNav } from "./MobileNav";
import { SearchTrigger } from "@/components/search/CommandPalette";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="CSE Atlas home">
      <svg viewBox="0 0 32 32" className="h-7 w-7" aria-hidden>
        <circle cx="16" cy="16" r="14.5" fill="none" stroke="currentColor" strokeOpacity=".25" />
        <path d="M16 3.5v25M3.5 16h25" stroke="currentColor" strokeOpacity=".18" />
        <circle cx="9" cy="11" r="2.6" className="fill-indigo-500" />
        <circle cx="22.5" cy="9.5" r="2.2" className="fill-teal-500" />
        <circle cx="20" cy="22" r="2.8" className="fill-violet-500" />
        <circle cx="10.5" cy="21.5" r="1.8" className="fill-blue-500" />
        <path d="M9 11 22.5 9.5 20 22 10.5 21.5Z M9 11 20 22" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="1.1" />
      </svg>
      <span className="font-serif text-lg font-semibold tracking-tight">CSE <span className="text-accent">Atlas</span></span>
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/85 backdrop-blur supports-[backdrop-filter]:bg-bg/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Logo />
        <nav aria-label="Primary" className="hidden flex-1 xl:block">
          <ul className="flex items-center gap-0.5">
            {PRIMARY_NAV.map((n) => (
              <li key={n.href}><Link href={n.href} className="rounded-md px-2.5 py-1.5 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg">{n.label}</Link></li>
            ))}
            <li className="group relative">
              <details className="relative">
                <summary className="cursor-pointer list-none rounded-md px-2.5 py-1.5 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg">More ▾</summary>
                <div className="absolute right-0 z-50 mt-1 grid w-[30rem] grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-2 shadow-xl">
                  {ALL_NAV.filter((n) => !PRIMARY_NAV.some((p) => p.href === n.href) && n.href !== "/").map((n) => (
                    <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 hover:bg-surface-2">
                      <span className="block text-sm font-medium text-fg">{n.label}</span>
                      <span className="block text-xs text-fg-subtle">{n.desc}</span>
                    </Link>
                  ))}
                </div>
              </details>
            </li>
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <SearchTrigger />
          <Link href="/bookmarks" className="hidden h-9 items-center rounded-lg px-2.5 text-sm text-fg-muted hover:bg-surface-2 hover:text-fg sm:inline-flex">Bookmarks</Link>
          <ThemeToggle />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}

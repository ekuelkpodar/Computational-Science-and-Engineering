"use client";
import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Search, Lightbulb } from "lucide-react";
import { matchProblems, explainMatch, aggregateRecommendations, type MatchableProblem } from "@/lib/recommendations/problem-matcher";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";

const EXAMPLES = ["Predict future demand", "Optimize delivery routes", "Reduce energy consumption", "Understand information propagation", "Model cascading failures", "Predict equipment failures", "Detect unusual transactions", "Simulate traffic congestion", "Improve hospital resource allocation", "Discover mathematical relationships in data", "Identify influential network nodes", "Understand collective behavior"];

function Finder({ problems, names }: { problems: MatchableProblem[]; names: Record<string, { name: string; href: string }> }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(sp.get("q") ?? "");
  useEffect(() => { const t = setTimeout(() => router.replace(q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname, { scroll: false }), 300); return () => clearTimeout(t); }, [q, router, pathname]);
  const matches = useMemo(() => matchProblems(q, problems, 12), [q, problems]);
  const agg = useMemo(() => aggregateRecommendations(matches), [matches]);
  return (
    <div>
      <label className="relative block">
        <span className="sr-only">Describe your problem</span>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-fg-subtle" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Describe your problem, e.g. “How do I optimize truck deliveries?”" className="h-14 w-full rounded-xl border border-border-strong bg-surface pl-12 pr-4 text-base outline-none focus:border-accent" data-testid="problem-input" />
      </label>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {EXAMPLES.map((e) => <button key={e} type="button" onClick={() => setQ(e)} className="rounded-md border border-border bg-surface px-2 py-1 text-xs text-fg-muted hover:border-accent hover:text-accent">{e}</button>)}
      </div>
      {q.trim().length > 2 && (
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]" aria-live="polite">
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-fg-subtle">Matching problems ({matches.length})</h2>
            {matches.length === 0 ? (
              <EmptyState title="No matching problems yet">Try describing the goal with different words (e.g. “forecast”, “optimize”, “simulate”, “detect”), or browse the problem themes below.</EmptyState>
            ) : (
              <ol className="space-y-3" data-testid="problem-results">
                {matches.map((m, i) => (
                  <li key={m.problem.id}>
                    <Card className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <Link href={`/problems/${m.problem.slug}`} className="text-base font-semibold hover:text-accent">{i + 1}. {m.problem.title}</Link>
                        <Badge tone="muted" title="Relevance score">{m.score.toFixed(1)}</Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-fg-muted">{m.problem.description}</p>
                      <p className="mt-2 flex gap-1.5 text-xs text-fg-subtle"><Lightbulb className="h-3.5 w-3.5 shrink-0" aria-hidden /><span><strong>Why recommended:</strong> {explainMatch(m)}</span></p>
                      <div className="mt-2 flex flex-wrap gap-1">{m.problem.disciplineIds.slice(0, 4).map((d) => names[d] && <Link key={d} href={names[d].href}><Badge>{names[d].name}</Badge></Link>)}</div>
                    </Card>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {matches.length > 0 && (
            <aside className="space-y-6">
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-fg-subtle">Recommended disciplines</h2>
                <ul className="space-y-2">{agg.disciplines.map((d) => names[d.id] && <li key={d.id} className="rounded-lg border border-border bg-surface p-3"><Link href={names[d.id].href} className="text-sm font-medium hover:text-accent">{names[d.id].name}</Link><p className="text-xs text-fg-subtle">Relevant to: {d.via.slice(0, 2).join("; ")}</p></li>)}</ul>
              </div>
              <div>
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-fg-subtle">Recommended computational approaches</h2>
                <ul className="space-y-2">{agg.methods.map((d) => names[d.id] && <li key={d.id} className="rounded-lg border border-border bg-surface p-3"><Link href={names[d.id].href} className="text-sm font-medium hover:text-accent">{names[d.id].name}</Link><p className="text-xs text-fg-subtle">Used for: {d.via.slice(0, 2).join("; ")}</p></li>)}</ul>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
export function ProblemFinder(props: Parameters<typeof Finder>[0]) {
  return <Suspense fallback={null}><Finder {...props} /></Suspense>;
}

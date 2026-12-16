"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Badge, List } from "@/components/ui/primitives";
import { DifficultyBadge } from "@/components/shared/Status";
import { withBase } from "@/lib/base-path";

/** Compact discipline record from public/data/compare.json (written by scripts/generate/build-content.ts). */
type Disc = {
  id: string; slug: string; name: string; summary: string; studies: string; primaryCategoryId: string;
  inputs: string[]; outputs: string[]; algorithms: string[]; applications: string[]; computationalRequirements: string;
  difficulty: string; prerequisites: string[]; careers: string[]; limitations: string[];
  conceptIds: string[]; methodIds: string[]; mathematicalFoundationIds: string[]; industryIds: string[]; toolIds: string[];
};
type CompareData = { disciplines: Disc[]; names: Record<string, string> };

let cache: Promise<CompareData> | null = null;
const loadCompareData = () => (cache ??= fetch(withBase("/data/compare.json")).then((r) => { if (!r.ok) throw new Error(`comparison data unavailable (${r.status})`); return r.json(); }));

/** Reads ?d=a,b from the URL and renders the comparison in the browser, so it works on static hosts. */
export function CompareView({ examples, exampleNames }: { examples: [string, string][]; exampleNames: Record<string, string> }) {
  const sp = useSearchParams();
  const [data, setData] = useState<CompareData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requested = useMemo(() => (sp.get("d") ?? "").split(",").filter(Boolean).slice(0, 4), [sp]);
  useEffect(() => {
    if (requested.length < 2) return;
    let live = true;
    loadCompareData().then((d) => { if (live) setData(d); }, (e) => { if (live) setError(String(e)); });
    return () => { live = false; };
  }, [requested.length]);
  const bySlug = useMemo(() => new Map((data?.disciplines ?? []).map((d) => [d.slug, d])), [data]);
  if (requested.length < 2 || !data) {
    if (requested.length >= 2) return <p role="status" className="text-fg-muted">{error ?? "Loading comparison…"}</p>;
    return (
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold">Example comparisons</h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {examples.filter(([a, b]) => exampleNames[a] && exampleNames[b]).map(([a, b]) => (
            <li key={a + b}><Link href={`/compare?d=${a},${b}`} className="block rounded-lg border border-border bg-surface p-3 text-sm hover:border-accent">{exampleNames[a]} <span className="text-fg-subtle">vs</span> {exampleNames[b]}</Link></li>
          ))}
        </ul>
      </section>
    );
  }
  const ds = requested.filter((s) => bySlug.has(s)).map((s) => bySlug.get(s)!);
  const nm = (id: string) => data.names[id] ?? null;
  const dims: { key: string; label: string; get: (d: Disc) => string[] }[] = [
    { key: "concepts", label: "Concepts", get: (d) => d.conceptIds },
    { key: "methods", label: "Computational methods", get: (d) => d.methodIds },
    { key: "math", label: "Mathematical foundations", get: (d) => d.mathematicalFoundationIds },
    { key: "industries", label: "Industries", get: (d) => d.industryIds },
    { key: "tools", label: "Software", get: (d) => d.toolIds },
  ];
  const shared = (get: (d: Disc) => string[]) => (ds.length ? ds.map(get).reduce((a, b) => a.filter((x) => b.includes(x))) : []);
  const unique = (d: Disc, get: (d: Disc) => string[]) => get(d).filter((x) => ds.every((o) => o === d || !get(o).includes(x)));
  const jaccard = (a: Disc, b: Disc) => {
    const A = new Set(dims.flatMap((x) => x.get(a))), B = new Set(dims.flatMap((x) => x.get(b)));
    const inter = [...A].filter((x) => B.has(x)).length;
    return inter / (A.size + B.size - inter || 1);
  };
  const rows: { label: string; render: (d: Disc) => React.ReactNode }[] = [
    { label: "Definition", render: (d) => d.summary },
    { label: "Purpose / what it studies", render: (d) => d.studies },
    { label: "Primary category", render: (d) => nm(d.primaryCategoryId) },
    { label: "Data requirements (inputs)", render: (d) => <List items={d.inputs} /> },
    { label: "Outputs", render: (d) => <List items={d.outputs} /> },
    { label: "Algorithms", render: (d) => <List items={d.algorithms} /> },
    { label: "Applications", render: (d) => <List items={d.applications} /> },
    { label: "Computational requirements", render: (d) => d.computationalRequirements },
    { label: "Learning difficulty", render: (d) => <DifficultyBadge level={d.difficulty} /> },
    { label: "Prerequisites", render: (d) => <List items={d.prerequisites} /> },
    { label: "Career opportunities", render: (d) => <List items={d.careers} /> },
    { label: "Limitations", render: (d) => <List items={d.limitations} /> },
  ];
  const sharedConcepts = shared(dims[0].get).map(nm).filter(Boolean);
  const sharedMethods = shared(dims[1].get).map(nm).filter(Boolean);
  const sharedMath = shared(dims[2].get).map(nm).filter(Boolean);
  const sharedInd = shared(dims[3].get).map(nm).filter(Boolean);


  return (
    <>
        {ds.length < 2 ? (
          <section>
            <h2 className="mb-3 font-serif text-xl font-semibold">Example comparisons</h2>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {examples.filter(([a, b]) => bySlug.has(a) && bySlug.has(b)).map(([a, b]) => (
                <li key={a + b}><Link href={`/compare?d=${a},${b}`} className="block rounded-lg border border-border bg-surface p-3 text-sm hover:border-accent">{bySlug.get(a)!.name} <span className="text-fg-subtle">vs</span> {bySlug.get(b)!.name}</Link></li>
              ))}
            </ul>
          </section>
        ) : (
          <div className="space-y-10" data-testid="comparison">
            <section aria-labelledby="sim-h" className="rounded-2xl border border-border bg-surface p-6">
              <h2 id="sim-h" className="font-serif text-xl font-semibold">Similarities and distinctions in plain language</h2>
              <div className="prose-atlas mt-3 text-[15px] text-fg-muted">
                <p><strong className="text-fg">What they share. </strong>{sharedMethods.length || sharedMath.length || sharedConcepts.length
                  ? `${ds.map((d) => d.name).join(" and ")} share ${[sharedMethods.length && `the methods ${sharedMethods.slice(0, 4).join(", ")}`, sharedMath.length && `mathematical foundations in ${sharedMath.slice(0, 4).join(", ")}`, sharedConcepts.length && `the concepts ${sharedConcepts.slice(0, 5).join(", ")}`].filter(Boolean).join("; ")}.${sharedInd.length ? ` Both are applied in ${sharedInd.slice(0, 4).join(", ")}.` : ""}`
                  : "These disciplines share few recorded methods or concepts — they approach different systems with different tools."}</p>
                {ds.map((d) => {
                  const u = unique(d, dims[1].get).map(nm).filter(Boolean);
                  const uc = unique(d, dims[0].get).map(nm).filter(Boolean);
                  return <p key={d.id}><strong className="text-fg">What is distinctive about {d.name}. </strong>It studies {d.studies.charAt(0).toLowerCase() + d.studies.slice(1).replace(/\.$/, "")}.{u.length ? ` Methods only it uses here: ${u.slice(0, 3).join(", ")}.` : ""}{uc.length ? ` Characteristic concepts: ${uc.slice(0, 4).join(", ")}.` : ""}</p>;
                })}
              </div>
            </section>

            <section aria-labelledby="ov-h">
              <h2 id="ov-h" className="mb-3 font-serif text-xl font-semibold">Overlap visualization</h2>
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
                  {dims.map((dim) => {
                    const sh = shared(dim.get).length;
                    return (
                      <div key={dim.key}>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-fg-subtle">{dim.label} — {sh} shared by all</p>
                        {ds.map((d) => {
                          const tot = dim.get(d).length || 1, un = unique(d, dim.get).length;
                          return (
                            <div key={d.id} className="mb-1 flex items-center gap-2 text-xs">
                              <span className="w-40 truncate text-fg-muted">{d.name}</span>
                              <div className="flex h-3 flex-1 overflow-hidden rounded bg-surface-2" role="img" aria-label={`${d.name}: ${sh} shared, ${un} unique, ${tot - sh - un} partly shared ${dim.label.toLowerCase()}`}>
                                <span className="bg-violet-500" style={{ width: `${(sh / tot) * 100}%` }} />
                                <span className="bg-sky-400" style={{ width: `${((tot - sh - un) / tot) * 100}%` }} />
                                <span className="bg-slate-300 dark:bg-slate-600" style={{ width: `${(un / tot) * 100}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                  <p className="flex flex-wrap gap-3 text-xs text-fg-subtle"><span><span className="mr-1 inline-block h-2 w-2 rounded bg-violet-500" />shared by all</span><span><span className="mr-1 inline-block h-2 w-2 rounded bg-sky-400" />shared by some</span><span><span className="mr-1 inline-block h-2 w-2 rounded bg-slate-300" />unique</span></p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-subtle">Pairwise similarity (Jaccard index over concepts, methods, math, industries and tools)</p>
                  <table className="w-full text-sm">
                    <thead><tr><th className="sr-only">Discipline</th>{ds.map((d) => <th key={d.id} className="px-2 py-1 text-left text-xs font-medium text-fg-muted">{d.name}</th>)}</tr></thead>
                    <tbody>{ds.map((a) => (
                      <tr key={a.id}><th scope="row" className="px-2 py-1 text-left text-xs font-medium text-fg-muted">{a.name}</th>
                        {ds.map((b) => { const j = jaccard(a, b); return <td key={b.id} className="px-2 py-1"><span className={`inline-block w-full rounded px-2 py-1 text-center font-mono text-xs ${j > 0.45 ? "text-accent-fg" : "text-fg"}`} style={{ background: `color-mix(in oklab, var(--accent) ${Math.round(j * 85)}%, transparent)` }}>{j.toFixed(2)}</span></td>; })}</tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </section>

            <section aria-labelledby="tbl-h">
              <h2 id="tbl-h" className="mb-3 font-serif text-xl font-semibold">Side by side</h2>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[48rem] text-sm">
                  <thead className="bg-surface-2"><tr><th className="w-48 px-3 py-2 text-left text-xs uppercase tracking-wider text-fg-subtle">Aspect</th>{ds.map((d) => <th key={d.id} className="px-3 py-2 text-left"><Link href={`/disciplines/${d.slug}`} className="font-semibold hover:text-accent">{d.name}</Link></th>)}</tr></thead>
                  <tbody className="divide-y divide-border align-top">
                    {rows.map((r) => <tr key={r.label}><th scope="row" className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-fg-subtle">{r.label}</th>{ds.map((d) => <td key={d.id} className="px-3 py-3 text-fg-muted">{r.render(d)}</td>)}</tr>)}
                    {dims.map((dim) => (
                      <tr key={dim.key}><th scope="row" className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-fg-subtle">{dim.label}</th>
                        {ds.map((d) => <td key={d.id} className="px-3 py-3"><div className="flex flex-wrap gap-1">{dim.get(d).map((id) => nm(id) && <Badge key={id} tone={shared(dim.get).includes(id) ? "accent" : "muted"}>{nm(id)}</Badge>)}</div></td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-fg-subtle">Highlighted badges are shared by all selected disciplines.</p>
            </section>
          </div>
        )}
    </>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { EquationBlock } from "@/components/shared/Equations";
import { Icon } from "@/components/shared/Icon";
import { AlertTriangle } from "lucide-react";

export async function generateStaticParams() { return (await getRepository().all("principles")).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getRepository().bySlug("principles", (await params).slug);
  return p ? { title: `${p.name} across disciplines`, description: p.summary } : { title: "Principle" };
}
const ROWS = [["modeled", "What is modeled"], ["systemRepresentation", "What represents the system"], ["changesOverTime", "What changes over time"], ["assumptions", "Mathematical assumptions"], ["sharedProperties", "Shared properties"], ["analogyBreaksDown", "Where the analogy breaks down"]] as const;

export default async function PrinciplePage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getOr404("principles", (await params).slug);
  const repo = getRepository();
  const [related, methods, discs] = await Promise.all([repo.refs(p.relatedPrincipleIds), repo.refs(p.methodIds), repo.refs(p.applications.map((a) => a.disciplineId).filter((x): x is string => Boolean(x)))]);
  const dmap = new Map(discs.map((d) => [d.id, d]));
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/connections", label: "Apply Anywhere" }, { label: p.name }]} />
        <Badge tone="accent" className="mb-2">Universal principle</Badge>
        <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold sm:text-4xl"><Icon name={p.icon} className="h-8 w-8 text-violet" />{p.name}</h1>
        <p className="mt-3 max-w-3xl text-lg text-fg-muted">{p.summary}</p>
      </Container></header>
      <Container className="space-y-10 py-8">
        <Section title="Across science"><p className="max-w-4xl text-[15px] leading-relaxed text-fg-muted">{p.explanation}</p></Section>
        {p.mathematicalForms.length > 0 && <div className="grid gap-4 lg:grid-cols-2">{p.mathematicalForms.map((e) => <EquationBlock key={e.name} eq={e} />)}</div>}
        <section aria-labelledby="apps-h">
          <h2 id="apps-h" className="mb-3 font-serif text-2xl font-semibold">{p.name} in {p.applications.length} domains</h2>
          <div className="overflow-x-auto rounded-xl border border-border" data-testid="principle-table">
            <table className="w-full min-w-[56rem] text-sm">
              <caption className="sr-only">Comparison of {p.name.toLowerCase()} across domains</caption>
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wider text-fg-subtle"><tr><th scope="col" className="w-40 px-3 py-2">Domain</th>{ROWS.map(([, l]) => <th key={l} scope="col" className="px-3 py-2">{l}</th>)}</tr></thead>
              <tbody className="divide-y divide-border align-top">
                {p.applications.map((a) => (
                  <tr key={a.domain + a.title}>
                    <th scope="row" className="px-3 py-3 text-left font-medium"><span className="block">{a.domain}</span><span className="block text-xs font-normal text-fg-muted">{a.title}</span>{a.disciplineId && dmap.get(a.disciplineId) && <Link href={dmap.get(a.disciplineId)!.href} className="mt-1 block text-xs font-normal text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">{dmap.get(a.disciplineId)!.name}</Link>}</th>
                    {ROWS.map(([k]) => <td key={k} className={`px-3 py-3 ${k === "analogyBreaksDown" ? "bg-amber-50/60 text-fg dark:bg-amber-950/20" : "text-fg-muted"}`}>{a[k]}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm dark:border-amber-900 dark:bg-amber-950/30"><AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden /><p><strong>Caution. </strong>{p.caution}</p></div>
        <div className="grid gap-6 md:grid-cols-2">
          <Section title="Related principles"><EntityChips items={related} /></Section>
          <Section title="Methods used to study it"><EntityChips items={methods} /></Section>
        </div>
      </Container>
    </article>
  );
}

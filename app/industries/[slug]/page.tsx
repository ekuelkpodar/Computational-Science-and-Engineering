import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge, List, Card } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips, EntityList } from "@/components/shared/EntityChips";
import { Section, CardGrid } from "@/components/shared/Section";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";
import { Icon } from "@/components/shared/Icon";
import { ArrowRight } from "lucide-react";

export async function generateStaticParams() { return (await getRepository().all("industries")).map((i) => ({ slug: i.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const i = await getRepository().bySlug("industries", (await params).slug);
  return i ? { title: i.name, description: i.overview.slice(0, 160) } : { title: "Industry" };
}
export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const ind = await getOr404("industries", (await params).slug);
  const repo = getRepository();
  const [apps, methods, tools, problems, relatedInd, allDisc, allTools] = await Promise.all([
    repo.all("applications"), repo.refs(ind.methodIds), repo.refs(ind.toolIds), repo.refs(ind.problemIds), repo.refs(ind.relatedIndustries.map((r) => r.id)), repo.all("disciplines"), repo.all("tools"),
  ]);
  const myApps = apps.filter((a) => a.industryId === ind.id);
  const disc = new Map(allDisc.map((d) => [d.id, d]));
  const toolName = new Map(allTools.map((t) => [t.id, t]));
  const otherDisc = allDisc.filter((d) => d.industries.some((x) => x.id === ind.id));
  const relExpl = new Map(ind.relatedIndustries.map((r) => [r.id, r.explanation]));
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/industries", label: "Industries" }, { label: ind.name }]} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <Badge tone="accent" className="mb-2">Industry {String(ind.number).padStart(2, "0")}</Badge>
            <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold sm:text-4xl"><Icon name={ind.icon} className="h-8 w-8 text-amber-600 dark:text-amber-400" />{ind.name}</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-fg-muted">{ind.overview}</p>
          </div>
          <div className="flex gap-2"><BookmarkButton id={ind.id} name={ind.name} href={`/industries/${ind.slug}`} type="industry" /><ShareButton title={ind.name} /></div>
        </div>
      </Container></header>
      <Container className="space-y-10 py-8">
        <section aria-labelledby="apps-h">
          <h2 id="apps-h" className="mb-1 font-serif text-2xl font-semibold">Computational disciplines applied in {ind.name.toLowerCase()}</h2>
          <p className="mb-4 text-sm text-fg-muted">Each card explains why the discipline is applicable, the method used, and its inputs, outputs and tools.</p>
          <div className="grid gap-4 lg:grid-cols-2" data-testid="industry-applications">
            {myApps.map((a) => {
              const d = disc.get(a.disciplineId);
              return (
                <Card key={a.id} id={a.id} className="scroll-mt-20 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">{d ? <Link href={`/disciplines/${d.slug}`} className="hover:underline">{d.name}</Link> : a.disciplineId}</p>
                  <h3 className="mt-1 text-lg font-semibold">{a.title}</h3>
                  <p className="mt-2 text-sm text-fg-muted"><strong className="text-fg">Why it applies: </strong>{a.explanation}</p>
                  <p className="mt-2 text-sm text-fg-muted"><strong className="text-fg">Application: </strong>{a.description}</p>
                  <p className="mt-2 text-sm text-fg-muted"><strong className="text-fg">Method: </strong>{a.method}</p>
                  <div className="mt-3 grid gap-3 text-sm sm:grid-cols-[1fr_auto_1fr]">
                    <div><p className="text-xs font-semibold uppercase text-fg-subtle">Inputs</p><List items={a.inputs} /></div>
                    <ArrowRight className="hidden h-4 w-4 self-center text-fg-subtle sm:block" aria-hidden />
                    <div><p className="text-xs font-semibold uppercase text-fg-subtle">Outputs</p><List items={a.outputs} /></div>
                  </div>
                  {a.toolIds.length > 0 && <p className="mt-3 flex flex-wrap gap-1">{a.toolIds.map((t) => toolName.get(t) ? <Link key={t} href={`/tools/${toolName.get(t)!.slug}`}><Badge>{toolName.get(t)!.name}</Badge></Link> : null)}</p>}
                </Card>
              );
            })}
          </div>
        </section>
        <div className="grid gap-8 lg:grid-cols-2">
          <Section title="Common business and scientific problems"><CardGrid items={ind.problems} tone="problem" /></Section>
          <div className="space-y-6">
            <Section title="Typical datasets"><List items={ind.datasets} /></Section>
            <Section title="Relevant mathematical models"><List items={ind.models} /></Section>
          </div>
        </div>
        <div className="grid gap-8 lg:grid-cols-3">
          <Section title="Computational methods"><EntityChips items={methods} /></Section>
          <Section title="Software tools"><EntityChips items={tools} /></Section>
          <Section title="Other disciplines mapped to this industry"><EntityChips max={20} items={otherDisc.map((d) => ({ id: d.id, type: "discipline", name: d.name, href: `/disciplines/${d.slug}`, summary: d.industries.find((x) => x.id === ind.id)?.explanation }))} /></Section>
        </div>
        <div className="grid gap-8 lg:grid-cols-2">
          <Section title="Implementation ideas"><List items={ind.implementationIdeas} /></Section>
          <Section title="Research opportunities"><List items={ind.researchOpportunities} /></Section>
        </div>
        {problems.length > 0 && <Section title="Problems in this industry"><EntityList items={problems} /></Section>}
        <Section title="Cross-industry relationships">
          <ul className="grid gap-3 md:grid-cols-2">{relatedInd.map((r) => <li key={r.id} className="rounded-xl border border-border bg-surface p-4"><Link className="font-medium hover:text-accent" href={r.href}>{r.name}</Link><p className="mt-1 text-sm text-fg-muted">{relExpl.get(r.id)}</p></li>)}</ul>
        </Section>
      </Container>
    </article>
  );
}

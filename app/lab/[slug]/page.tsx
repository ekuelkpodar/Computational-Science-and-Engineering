import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getRepository } from "@/lib/repository";
import { Container, Badge, List } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { MathTex } from "@/components/shared/Math";
import { Icon } from "@/components/shared/Icon";
import { DemoHost } from "@/components/demonstrations/DemoHost";
import { DEMOS } from "@/lib/simulations/demos";
import { ShieldCheck } from "lucide-react";

export function generateStaticParams() { return DEMOS.map((d) => ({ slug: d.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = DEMOS.find((x) => x.slug === slug);
  return d ? { title: d.title, description: d.summary } : { title: "Demonstration" };
}
export default async function DemoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = DEMOS.find((x) => x.slug === slug);
  if (!d) notFound();
  const repo = getRepository();
  const [disciplines, methods, industries] = await Promise.all([repo.refs(d.disciplineIds), repo.refs(d.methodIds), repo.refs(d.industryIds)]);
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/lab", label: "Interactive Lab" }, { label: d.title }]} />
        <Badge tone="accent" className="mb-2">Interactive demonstration</Badge>
        <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold sm:text-4xl"><Icon name={d.icon} className="h-8 w-8 text-teal" />{d.title}</h1>
        <p className="mt-3 max-w-3xl text-lg text-fg-muted">{d.summary}</p>
      </Container></header>
      <Container className="space-y-10 py-8">
        <section aria-label="Simulation" data-testid="demo-host"><DemoHost slug={d.slug} /></section>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-8">
            <Section title="Explanation"><div className="prose-atlas text-[15px] text-fg-muted">{d.explanation.map((p) => <p key={p.slice(0, 30)}>{p}</p>)}</div></Section>
            <Section title="Mathematical model">
              <div className="space-y-3 rounded-xl border border-border bg-surface p-4">{d.model.latex.map((l) => <div key={l} className="overflow-x-auto"><MathTex tex={l} display /></div>)}<p className="text-sm text-fg-muted">{d.model.description}</p></div>
            </Section>
            <Section title="Parameters"><dl className="grid gap-2 text-sm sm:grid-cols-[auto_1fr]">{d.parameters.map((p) => <div key={p.name} className="contents"><dt className="font-medium">{p.name}</dt><dd className="text-fg-muted">{p.description}</dd></div>)}</dl></Section>
            <Section title="Interpreting the results"><List items={d.interpretation} /></Section>
            <Section title="Limitations"><List items={d.limitations} /></Section>
            <p className="flex gap-2 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-sm dark:border-emerald-900 dark:bg-emerald-950/20"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden /><span><strong>Validation. </strong>{d.validation}</span></p>
          </div>
          <aside className="space-y-6">
            <Section title="Related disciplines"><EntityChips items={disciplines} /></Section>
            <Section title="Methods"><EntityChips items={methods} /></Section>
            <Section title="Industries"><EntityChips items={industries} /></Section>
            <Section title="Industry applications"><List items={d.industryApplications} /></Section>
          </aside>
        </div>
      </Container>
    </article>
  );
}

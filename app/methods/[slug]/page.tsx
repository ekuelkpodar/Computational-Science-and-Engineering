import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404, referencesFor } from "@/lib/content/server";
import { Container, Badge, List, Card } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips, EntityList } from "@/components/shared/EntityChips";
import { Section, CardGrid } from "@/components/shared/Section";
import { EquationBlock } from "@/components/shared/Equations";
import { ReferenceList } from "@/components/shared/References";
import { VerificationBadge, DifficultyBadge } from "@/components/shared/Status";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";
import { Icon } from "@/components/shared/Icon";
import { CheckCircle2, XCircle } from "lucide-react";

export async function generateStaticParams() {
  return (await getRepository().all("methods")).map((m) => ({ slug: m.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = await getRepository().bySlug("methods", (await params).slug);
  return m ? { title: m.name, description: m.definition } : { title: "Method" };
}

export default async function MethodPage({ params }: { params: Promise<{ slug: string }> }) {
  const m = await getOr404("methods", (await params).slug);
  const repo = getRepository();
  const [math, industries, tools, related, disciplines, problems, refs] = await Promise.all([
    repo.refs(m.mathematicalFoundationIds), repo.refs(m.industryIds), repo.refs(m.toolIds), repo.refs(m.relatedMethodIds), repo.refs(m.disciplineIds), repo.refs(m.problemIds), referencesFor(m.referenceIds),
  ]);
  return (
    <article>
      <header className="border-b border-border bg-grid">
        <Container className="py-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/methods", label: "Methods" }, { label: m.name }]} />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="mb-2 flex flex-wrap gap-2"><Badge tone="accent">Method family {String(m.number).padStart(2, "0")}</Badge><DifficultyBadge level={m.difficulty} /><VerificationBadge status={m.verificationStatus} /></div>
              <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"><Icon name={m.icon} className="h-8 w-8 text-violet" />{m.name}</h1>
              <p className="mt-3 text-lg text-fg-muted">{m.definition}</p>
            </div>
            <div className="flex gap-2"><BookmarkButton id={m.id} name={m.name} href={`/methods/${m.slug}`} type="method" /><ShareButton title={m.name} /></div>
          </div>
        </Container>
      </header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Section title="What it does"><p className="text-[15px] leading-relaxed text-fg-muted">{m.whatItDoes}</p></Section>
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-4"><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />When to use it</h3><List items={m.whenToUse} /></Card>
            <Card className="p-4"><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><XCircle className="h-4 w-4 text-rose-500" aria-hidden />When it is inappropriate</h3><List items={m.whenNotToUse} /></Card>
          </div>
          <section aria-labelledby="tech-h">
            <h2 id="tech-h" className="mb-3 font-serif text-xl font-semibold">Algorithms and techniques</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {m.techniques.map((t) => (
                <Card key={t.id} id={t.id} className="scroll-mt-20 p-4">
                  <h3 className="font-semibold">{t.name}</h3>
                  <p className="mt-1 text-sm text-fg-muted">{t.description}</p>
                  <p className="mt-2 text-xs text-fg-subtle"><strong>Use case:</strong> {t.useCase}</p>
                  {t.complexity && <p className="mt-1 font-mono text-xs text-fg-subtle">Cost: {t.complexity}</p>}
                </Card>
              ))}
            </div>
          </section>
          {m.equations.length > 0 && <div className="grid gap-4 lg:grid-cols-2">{m.equations.map((e) => <EquationBlock key={e.name} eq={e} />)}</div>}
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Required data"><List items={m.requiredData} /></Section>
            <Section title="Assumptions"><List items={m.assumptions} /></Section>
            <Section title="Typical outputs"><List items={m.outputs} /></Section>
            <Section title="Computational cost"><p className="text-sm text-fg-muted">{m.costConsiderations}</p></Section>
          </div>
          <Section title="Applications"><CardGrid items={m.applications} /></Section>
          <Section title="Educational examples"><List items={m.educationalExamples} /></Section>
          <Section title={`Disciplines using ${m.name.toLowerCase()} (${disciplines.length})`}><EntityChips items={disciplines} /></Section>
          {problems.length > 0 && <Section title="Problems it helps solve"><EntityList items={problems} /></Section>}
          <Section title="References"><ReferenceList refs={refs} /></Section>
        </div>
        <aside className="space-y-6">
          <Section title="Mathematical foundations"><EntityChips items={math} /></Section>
          <Section title="Python packages & tools"><EntityChips items={tools} /></Section>
          <Section title="Industries"><EntityChips items={industries} /></Section>
          <Section title="Related methods"><EntityChips items={related} /></Section>
        </aside>
      </Container>
    </article>
  );
}

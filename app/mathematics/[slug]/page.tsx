import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge, List } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { EquationBlock } from "@/components/shared/Equations";
import { DifficultyBadge } from "@/components/shared/Status";

export async function generateStaticParams() { return (await getRepository().all("math")).map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = await getRepository().bySlug("math", (await params).slug);
  return m ? { title: m.name, description: m.summary } : { title: "Mathematics" };
}
export default async function MathPage({ params }: { params: Promise<{ slug: string }> }) {
  const m = await getOr404("math", (await params).slug);
  const repo = getRepository();
  const [prereq, disciplines, methods, all] = await Promise.all([repo.refs(m.prerequisiteIds), repo.refs(m.disciplineIds), repo.refs(m.methodIds), repo.all("math")]);
  const leadsTo = await repo.refs(all.filter((x) => x.prerequisiteIds.includes(m.id)).map((x) => x.id));
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/mathematics", label: "Mathematics" }, { label: m.name }]} />
        <div className="mb-2 flex gap-2"><Badge tone="accent">Mathematical foundation</Badge><DifficultyBadge level={m.difficulty} /></div>
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{m.name}</h1>
        <p className="mt-3 max-w-3xl text-lg text-fg-muted">{m.summary}</p>
      </Container></header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Section title="Explanation"><p className="text-[15px] leading-relaxed text-fg-muted">{m.explanation}</p></Section>
          <Section title="Used for"><List items={m.usedFor} /></Section>
          {m.equations.length > 0 && <div className="grid gap-4 lg:grid-cols-2">{m.equations.map((e) => <EquationBlock key={e.name} eq={e} />)}</div>}
          <Section title={`Disciplines that depend on it (${disciplines.length})`}><EntityChips items={disciplines} /></Section>
          {m.learningResources.length > 0 && <Section title="Learning resources"><List items={m.learningResources.map((r) => `${r.title}${r.authors?.length ? ` — ${r.authors.join(", ")}` : ""}${r.provider ? ` (${r.provider})` : ""}`)} /></Section>}
        </div>
        <aside className="space-y-6">
          <Section title="Prerequisites"><EntityChips items={prereq} /></Section>
          <Section title="Leads to"><EntityChips items={leadsTo} /></Section>
          <Section title="Methods built on it"><EntityChips items={methods} /></Section>
        </aside>
      </Container>
    </article>
  );
}

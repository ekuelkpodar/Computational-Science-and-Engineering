import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404, referencesFor } from "@/lib/content/server";
import { Container, Badge, List } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { ReferenceList } from "@/components/shared/References";
import { DifficultyBadge } from "@/components/shared/Status";
import { Icon } from "@/components/shared/Icon";
import { PathProgress } from "@/components/learning/PathProgress";

export async function generateStaticParams() { return (await getRepository().all("paths")).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getRepository().bySlug("paths", (await params).slug);
  return p ? { title: p.title, description: p.description.slice(0, 160) } : { title: "Learning path" };
}
const Res = ({ items }: { items: { title: string; provider?: string; url?: string; authors?: string[] }[] }) => (
  <ul className="space-y-1.5 text-sm">{items.map((r) => <li key={r.title} className="text-fg-muted">{r.url ? <a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : <span className="text-fg">{r.title}</span>}{r.provider ? ` — ${r.provider}` : ""}{r.authors?.length ? ` — ${r.authors.join(", ")}` : ""}</li>)}</ul>
);
export default async function PathPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getOr404("paths", (await params).slug);
  const repo = getRepository();
  const [tools, books, linkRefs] = await Promise.all([repo.refs(p.toolIds), referencesFor(p.referenceIds), repo.refs(p.steps.flatMap((s) => s.entityIds))]);
  const lm = new Map(linkRefs.map((r) => [r.id, r]));
  const steps = p.steps.map((s) => ({ id: s.id, title: s.title, description: s.description, estimatedHours: s.estimatedHours, links: s.entityIds.map((id) => lm.get(id)).filter((x): x is NonNullable<typeof x> => Boolean(x)).map((r) => ({ id: r.id, name: r.name, href: r.href })) }));
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/learning", label: "Learning paths" }, { label: p.title }]} />
        <div className="mb-2 flex gap-2"><Badge tone="accent">Path {p.number}</Badge><DifficultyBadge level={p.difficulty} /><Badge>{p.estimatedEffort}</Badge></div>
        <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold sm:text-4xl"><Icon name={p.icon} className="h-8 w-8 text-teal" />{p.title}</h1>
        <p className="mt-3 max-w-3xl text-lg text-fg-muted">{p.description}</p>
        <p className="mt-2 text-sm text-fg-subtle"><strong>Intended audience:</strong> {p.audience}</p>
      </Container></header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <Section title="Learning objectives"><List items={p.objectives} /></Section>
          <section aria-labelledby="steps-h"><h2 id="steps-h" className="mb-3 font-serif text-xl font-semibold">Ordered sequence of topics</h2><PathProgress pathId={p.id} title={p.title} steps={steps} /></section>
          <Section title="Practical exercises"><List items={p.exercises} /></Section>
          <div className="grid gap-6 md:grid-cols-3">
            <Section title="Beginner projects"><List items={p.beginnerProjects} /></Section>
            <Section title="Intermediate projects"><List items={p.intermediateProjects} /></Section>
            <Section title="Advanced projects"><List items={p.advancedProjects} /></Section>
          </div>
        </div>
        <aside className="space-y-6">
          <Section title="Prerequisites"><List items={p.prerequisites} /></Section>
          <Section title="Recommended tools"><EntityChips items={tools} /></Section>
          <Section title="Suggested books"><ReferenceList refs={books} /></Section>
          <Section title="University courses"><Res items={p.courses} /></Section>
          {p.resources.length > 0 && <Section title="Educational resources"><Res items={p.resources} /></Section>}
        </aside>
      </Container>
    </article>
  );
}

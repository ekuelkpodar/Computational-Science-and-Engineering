import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge, List } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { DifficultyBadge } from "@/components/shared/Status";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";

export async function generateStaticParams() { return (await getRepository().all("projects")).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getRepository().bySlug("projects", (await params).slug);
  return p ? { title: p.title, description: p.description.slice(0, 160) } : { title: "Project" };
}
export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getOr404("projects", (await params).slug);
  const repo = getRepository();
  const [disciplines, methods, math, tools, industries] = await Promise.all([repo.refs(p.disciplineIds), repo.refs(p.methodIds), repo.refs(p.mathPrerequisiteIds), repo.refs(p.toolIds), repo.refs(p.industryIds)]);
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/projects", label: "Projects" }, { label: p.title }]} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2 flex gap-2"><DifficultyBadge level={p.difficulty} /><Badge>Effort: {p.effort}</Badge></div>
            <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{p.title}</h1>
            <p className="mt-3 text-lg text-fg-muted">{p.description}</p>
          </div>
          <div className="flex gap-2"><BookmarkButton id={p.id} name={p.title} href={`/projects/${p.slug}`} type="project" /><ShareButton title={p.title} /></div>
        </div>
      </Container></header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Section title="Problem statement"><p className="text-[15px] text-fg-muted">{p.problemStatement}</p></Section>
          <Section title="Learning outcomes"><List items={p.learningOutcomes} /></Section>
          <Section title="Implementation outline"><ol className="list-decimal space-y-2 pl-5 text-sm text-fg-muted marker:font-mono marker:text-accent">{p.steps.map((s) => <li key={s}>{s}</li>)}</ol></Section>
          <Section title="Expected results"><p className="text-sm text-fg-muted">{p.expectedResults}</p></Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Datasets"><List items={p.datasets} /></Section>
            <Section title="Evaluation metrics"><List items={p.metrics} /></Section>
          </div>
          <Section title="Suggested extensions"><List items={p.extensions} /></Section>
          <Section title="Industry relevance"><p className="text-sm text-fg-muted">{p.industryRelevance}</p></Section>
        </div>
        <aside className="space-y-6">
          <Section title="Disciplines"><EntityChips items={disciplines} /></Section>
          <Section title="Mathematical prerequisites"><EntityChips items={math} /></Section>
          <Section title="Methods"><EntityChips items={methods} /></Section>
          <Section title="Tools"><EntityChips items={tools} /></Section>
          <Section title="Industries"><EntityChips items={industries} /></Section>
        </aside>
      </Container>
    </article>
  );
}

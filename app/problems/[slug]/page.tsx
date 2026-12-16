import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge, List, Card } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips, EntityList } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";
import { titleCase } from "@/lib/utils";

export async function generateStaticParams() { return (await getRepository().all("problems")).map((p) => ({ slug: p.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await getRepository().bySlug("problems", (await params).slug);
  return p ? { title: p.title, description: p.description.slice(0, 160) } : { title: "Problem" };
}
export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = await getOr404("problems", (await params).slug);
  const repo = getRepository();
  const [disciplines, methods, tools, industries] = await Promise.all([repo.refs(p.disciplineIds), repo.refs(p.methodIds), repo.refs(p.toolIds), repo.refs(p.industryIds)]);
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/problems", label: "Problems" }, { label: p.title }]} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <Badge tone="accent" className="mb-2">{titleCase(p.theme.replace(/-/g, " ")).replace(/^Ai\b/, "AI")}</Badge>
            <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{p.title}</h1>
            <p className="mt-3 text-[16px] leading-relaxed text-fg-muted">{p.description}</p>
            <p className="mt-2 text-xs text-fg-subtle">Also phrased as: {p.synonyms.join(" · ")}</p>
          </div>
          <div className="flex gap-2"><BookmarkButton id={p.id} name={p.title} href={`/problems/${p.slug}`} type="problem" /><ShareButton title={p.title} /></div>
        </div>
      </Container></header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Section title="Relevant scientific disciplines"><EntityList items={disciplines} /></Section>
          <Section title="Recommended computational approaches"><List items={p.approaches} /></Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Applicable algorithms"><List items={p.algorithms} /></Section>
            <Section title="Evaluation metrics"><List items={p.metrics} /></Section>
            <Section title="Required inputs"><List items={p.inputs} /></Section>
            <Section title="Expected outputs"><List items={p.outputs} /></Section>
          </div>
          <Section title="Data requirements"><p className="text-sm text-fg-muted">{p.dataRequirements}</p></Section>
          <Section title="Limitations"><List items={p.limitations} /></Section>
          <Section title="Example project"><Card className="p-4 text-sm">{p.exampleProject}</Card></Section>
          <Section title="Alternative approaches"><List items={p.alternatives} /></Section>
        </div>
        <aside className="space-y-6">
          <Section title="Methods"><EntityChips items={methods} /></Section>
          <Section title="Software tools"><EntityChips items={tools} /></Section>
          <Section title="Industries"><EntityChips items={industries} /></Section>
        </aside>
      </Container>
    </article>
  );
}

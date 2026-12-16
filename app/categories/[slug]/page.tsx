import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { getOr404, referencesFor } from "@/lib/content/server";
import { Container, Badge, List, Card } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section, CardGrid } from "@/components/shared/Section";
import { ReferenceList } from "@/components/shared/References";
import { VerificationBadge } from "@/components/shared/Status";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";
import { Icon } from "@/components/shared/Icon";
import { groupStyle } from "@/lib/ui/groups";
import { cn } from "@/lib/utils";

export async function generateStaticParams() {
  return (await getRepository().all("categories")).map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getRepository().bySlug("categories", (await params).slug);
  return c ? { title: c.name, description: c.definition || undefined } : { title: "Category" };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getOr404("categories", (await params).slug);
  const repo = getRepository();
  const [disciplines, math, methods, industries, related, refs] = await Promise.all([
    repo.all("disciplines"), repo.refs(c.mathematicalFoundationIds), repo.refs(c.methodIds), repo.refs(c.industryIds), repo.refs(c.relatedCategoryIds), referencesFor(c.referenceIds),
  ]);
  const st = groupStyle(c.groupId);
  const primary = disciplines.filter((d) => d.primaryCategoryId === c.id).sort((a, b) => a.name.localeCompare(b.name));
  const secondary = disciplines.filter((d) => d.categoryIds.includes(c.id) && d.primaryCategoryId !== c.id);
  return (
    <article>
      <header className={cn("border-b border-border bg-grid")}>
        <Container className="py-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/categories", label: "Categories" }, { label: c.name }]} />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge className={cn(st.soft, st.text, "border-transparent")}>{c.groupName}</Badge>
                <Badge tone="muted">Category {String(c.number).padStart(2, "0")}</Badge>
                <VerificationBadge status={c.verificationStatus} />
              </div>
              <h1 className="flex items-center gap-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"><Icon name={c.icon} className={cn("h-8 w-8", st.text)} />{c.name}</h1>
              {c.classification && <p className="mt-1 text-xs text-fg-subtle">{c.classification}</p>}
              <p className="mt-3 text-lg text-fg-muted">{c.definition}</p>
            </div>
            <div className="flex gap-2"><BookmarkButton id={c.id} name={c.name} href={`/categories/${c.slug}`} type="category" /><ShareButton title={c.name} /></div>
          </div>
        </Container>
      </header>
      <Container className="space-y-10 py-8">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="space-y-8">
            <section className="rounded-2xl border border-border bg-surface p-6"><h2 className="text-xs font-semibold uppercase tracking-wider text-accent">Introduction</h2><p className="mt-2 text-[17px] leading-relaxed">{c.introduction}</p></section>
            <Section title="Technical overview"><p className="text-[15px] leading-relaxed text-fg-muted">{c.technicalOverview}</p></Section>
            <Section title="Why it matters"><p className="text-[15px] leading-relaxed text-fg-muted">{c.whyItMatters}</p></Section>
            <Section title="Problems addressed"><CardGrid items={c.problemsAddressed} tone="problem" /></Section>
            <Section title="Practical applications"><CardGrid items={c.applications} /></Section>
          </div>
          <aside className="space-y-6">
            <Section title="Mathematical foundations"><EntityChips items={math} /></Section>
            <Section title="Common methods"><EntityChips items={methods} /></Section>
            <Section title="Major industries"><EntityChips items={industries} /></Section>
            <Section title="Related categories"><EntityChips items={related} /></Section>
            <Section title="Learning recommendations"><List items={c.learningRecommendations} /></Section>
          </aside>
        </div>
        <section aria-labelledby="disc-h">
          <h2 id="disc-h" className="mb-3 font-serif text-2xl font-semibold">Disciplines ({primary.length + secondary.length})</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="category-disciplines">
            {primary.map((d) => (
              <li key={d.id}><Card className="h-full p-4"><Link href={`/disciplines/${d.slug}`} className="font-semibold hover:text-accent">{d.name}{d.acronym ? ` (${d.acronym})` : ""}</Link><p className="mt-1 line-clamp-3 text-sm text-fg-muted">{d.summary}</p><p className="mt-2 text-xs text-fg-subtle">{d.conceptIds.length} concepts · {d.difficulty}</p></Card></li>
            ))}
          </ul>
          {secondary.length > 0 && (<><h3 className="mb-2 mt-6 text-sm font-semibold uppercase tracking-wider text-fg-subtle">Also listed here (primary category elsewhere)</h3><EntityChips items={secondary.map((d) => ({ id: d.id, type: "discipline", name: d.name, href: `/disciplines/${d.slug}`, summary: d.summary }))} /></>)}
        </section>
        <Section title="References"><ReferenceList refs={refs} /></Section>
      </Container>
    </article>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Network, ArrowRight, Cpu, AlertTriangle, Briefcase, Hammer } from "lucide-react";
import { getRepository } from "@/lib/repository";
import { getOr404, referencesFor, jsonLd } from "@/lib/content/server";
import { Container, Badge, Card, List } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { VerificationBadge, DifficultyBadge } from "@/components/shared/Status";
import { BookmarkButton, ShareButton, CompareLink } from "@/components/shared/Actions";
import { Tabs } from "@/components/shared/Tabs";
import { EntityChips, EntityList } from "@/components/shared/EntityChips";
import { Section, FlowDiagram, CardGrid } from "@/components/shared/Section";
import { EquationBlock } from "@/components/shared/Equations";
import { ReferenceList } from "@/components/shared/References";
import { Icon } from "@/components/shared/Icon";
import { groupStyle } from "@/lib/ui/groups";
import { cn } from "@/lib/utils";
import { SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  return (await getRepository().all("disciplines")).map((d) => ({ slug: d.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const d = await getRepository().bySlug("disciplines", (await params).slug);
  if (!d) return { title: "Discipline" };
  return { title: d.acronym ? `${d.name} (${d.acronym})` : d.name, description: d.summary, alternates: { canonical: `/disciplines/${d.slug}` }, openGraph: { title: d.name, description: d.summary, type: "article" } };
}

export default async function DisciplinePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await getOr404("disciplines", slug, "discipline");
  const repo = getRepository();
  const [category, math, methods, tools, related, prereqs, categories, engines, refs, problems, projects, principles, datasets, allConcepts, allTools, allApps] = await Promise.all([
    repo.bySlug("categories", d.primaryCategoryId.replace("category-", "")).then(async () => (await repo.all("categories")).find((c) => c.id === d.primaryCategoryId)),
    repo.refs(d.mathematicalFoundationIds), repo.refs(d.methodIds), repo.refs(d.toolIds),
    repo.refs(d.relatedDisciplines.map((r) => r.id)), repo.refs(d.prerequisiteIds), repo.refs(d.categoryIds), repo.refs(d.engineIds),
    referencesFor(d.referenceIds), repo.refs(d.problemIds), repo.refs(d.projectIds), repo.refs(d.principleIds), repo.refs(d.datasetIds),
    repo.all("concepts"), repo.all("tools"), repo.all("applications"),
  ]);
  const industries = await repo.refs(d.industries.map((i) => i.id));
  const indName = new Map(industries.map((i) => [i.id, i]));
  const conceptRecs = d.conceptIds.map((id) => allConcepts.find((c) => c.id === id)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const toolRecs = d.toolIds.map((id) => allTools.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => Boolean(t));
  const appRecs = d.applicationIds.map((id) => allApps.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => Boolean(a));
  const relExpl = new Map(d.relatedDisciplines.map((r) => [r.id, r.explanation]));
  const st = groupStyle(d.groupId);
  const next = related[0];

  const sidebar = (
    <div className="space-y-6">
      <Section title="Related disciplines"><EntityChips items={related} /></Section>
      <Section title="Prerequisites">
        <List items={d.prerequisites} />
        {prereqs.length > 0 && <EntityChips items={prereqs} className="mt-2" />}
      </Section>
      <Section title="Relevant tools"><EntityChips items={tools} /></Section>
      <Section title="Related industries"><EntityChips items={industries} /></Section>
      {next && (
        <Section title="Recommended next topic">
          <Link href={next.href} className="block rounded-xl border border-border bg-surface p-3 hover:border-accent">
            <span className="text-sm font-medium text-fg">{next.name} <ArrowRight className="inline h-3.5 w-3.5" /></span>
            <span className="mt-1 block text-xs text-fg-muted">{relExpl.get(next.id)}</span>
          </Link>
        </Section>
      )}
    </div>
  );

  const tabs = [
    {
      id: "overview", label: "Overview", content: (
        <div className="space-y-8">
          <Section title="What it studies"><p className="text-sm text-fg-muted">{d.studies}</p></Section>
          <Section title="Technical explanation">
            <div className="prose-atlas max-w-3xl text-[15px] text-fg-muted"><p>{d.technicalExplanation}</p></div>
          </Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Typical inputs"><List items={d.inputs} /></Section>
            <Section title="Typical outputs"><List items={d.outputs} /></Section>
          </div>
          <Section title="What someone can build with it"><CardGrid items={d.buildIdeas} /></Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Limitations"><ul className="space-y-2">{d.limitations.map((l) => <li key={l} className="flex gap-2 text-sm text-fg-muted"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />{l}</li>)}</ul></Section>
            <div className="space-y-6">
              <Section title="Career opportunities"><ul className="flex flex-wrap gap-1.5">{d.careers.map((c) => <li key={c}><Badge><Briefcase className="h-3 w-3" aria-hidden />{c}</Badge></li>)}</ul></Section>
              <Section title="Computational requirements"><p className="flex gap-2 text-sm text-fg-muted"><Cpu className="mt-0.5 h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />{d.computationalRequirements}</p></Section>
            </div>
          </div>
          <Section title="How to begin learning">
            <ul className="space-y-1.5 text-sm">{d.learningResources.map((r) => (
              <li key={r.title} className="text-fg-muted"><Badge tone="muted" className="mr-2">{r.type}</Badge>{r.url ? <a href={r.url} className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" target="_blank" rel="noopener noreferrer">{r.title}</a> : <span className="text-fg">{r.title}</span>}{r.authors?.length ? ` — ${r.authors.join(", ")}` : ""}{r.provider ? ` · ${r.provider}` : ""}</li>
            ))}</ul>
          </Section>
        </div>
      ),
    },
    {
      id: "concepts", label: "Concepts", count: conceptRecs.length, content: (
        <div className="grid gap-3 md:grid-cols-2">
          {conceptRecs.map((c) => (
            <details key={c.id} className="group rounded-xl border border-border bg-surface p-4 open:shadow-sm">
              <summary className="cursor-pointer list-none">
                <span className="flex items-center justify-between gap-2"><span className="font-medium text-fg">{c.name}</span><span className="text-xs text-fg-subtle group-open:hidden">Expand</span></span>
                <span className="mt-1 block text-sm text-fg-muted">{c.plainDefinition}</span>
              </summary>
              <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm text-fg-muted">
                <p><strong className="text-fg">Why it matters:</strong> {c.whyItMatters}</p>
                <p><strong className="text-fg">Example:</strong> {c.example}</p>
                <Link href={`/concepts/${c.slug}`} className="inline-block text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">Open concept page →</Link>
              </div>
            </details>
          ))}
          {conceptRecs.length === 0 && <p className="text-sm text-fg-subtle">Concept records for this discipline are still being written.</p>}
        </div>
      ),
    },
    {
      id: "mathematics", label: "Mathematics", count: math.length, content: (
        <div className="space-y-6">
          <Section title="Mathematical foundations"><EntityChips items={math} /></Section>
          {d.equations.length > 0 ? <div className="grid gap-4 lg:grid-cols-2">{d.equations.map((e) => <EquationBlock key={e.name} eq={e} />)}</div> : <p className="text-sm text-fg-subtle">No single governing equation characterizes this field; see the concept pages for specific mathematical representations.</p>}
        </div>
      ),
    },
    {
      id: "methods", label: "Methods", count: methods.length, content: (
        <div className="space-y-6">
          <Section title="Computational methods"><EntityList items={methods} /></Section>
          <div className="grid gap-6 md:grid-cols-2">
            <Section title="Algorithms"><List items={d.algorithms} /></Section>
            <Section title="Models"><List items={d.models} /></Section>
          </div>
          {engines.length > 0 && <Section title="Proposed computational engines" description="Future integration targets for the Universal Scientific Discovery Engine (not yet implemented)."><EntityChips items={engines} /></Section>}
        </div>
      ),
    },
    {
      id: "applications", label: "Applications", count: d.applications.length + appRecs.length, content: (
        <div className="space-y-6">
          <Section title="Real-world applications"><CardGrid items={d.applications} /></Section>
          {appRecs.length > 0 && (
            <Section title="Industry applications using this discipline">
              <div className="grid gap-3 md:grid-cols-2">{appRecs.map((a) => (
                <Card key={a.id} className="p-4"><p className="font-medium">{a.title}</p><p className="mt-1 text-sm text-fg-muted">{a.description}</p><p className="mt-2 text-xs text-fg-subtle">Method: {a.method}</p></Card>
              ))}</div>
            </Section>
          )}
          {problems.length > 0 && <Section title="Problems this discipline helps solve"><EntityChips items={problems} /></Section>}
        </div>
      ),
    },
    {
      id: "industries", label: "Industries", count: d.industries.length, content: (
        <ul className="grid gap-3 md:grid-cols-2">{d.industries.map((i) => {
          const r = indName.get(i.id);
          return r && <li key={i.id} className="rounded-xl border border-border bg-surface p-4"><Link href={r.href} className="font-medium text-fg hover:text-accent">{r.name}</Link><p className="mt-1 text-sm text-fg-muted">{i.explanation}</p></li>;
        })}</ul>
      ),
    },
    {
      id: "software", label: "Software", count: toolRecs.length, content: (
        <div className="space-y-6">
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <caption className="sr-only">Software tools for {d.name}</caption>
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wider text-fg-subtle"><tr><th className="px-4 py-2">Tool</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">License</th><th className="px-4 py-2">Purpose</th></tr></thead>
              <tbody className="divide-y divide-border">{toolRecs.map((t) => (
                <tr key={t.id}><td className="px-4 py-2 font-medium"><Link href={`/tools/${t.slug}`} className="hover:text-accent">{t.name}</Link></td><td className="px-4 py-2 text-fg-muted">{t.kind}</td><td className="px-4 py-2 text-fg-muted">{t.license}</td><td className="px-4 py-2 text-fg-muted">{t.purpose}</td></tr>
              ))}</tbody>
            </table>
          </div>
          {tools.length > toolRecs.length && <EntityChips items={tools.filter((t) => !toolRecs.some((r) => r.id === t.id))} />}
          <Section title="Relevant datasets"><List items={d.datasets} />{datasets.length > 0 && <EntityChips className="mt-2" items={datasets} />}</Section>
        </div>
      ),
    },
    {
      id: "projects", label: "Projects", count: projects.length + d.buildIdeas.length, content: (
        <div className="space-y-6">
          {projects.length > 0 && <Section title="Educational projects"><EntityList items={projects} /></Section>}
          <Section title="Build ideas"><ul className="space-y-2">{d.buildIdeas.map((b) => <li key={b} className="flex gap-2 text-sm text-fg-muted"><Hammer className="mt-0.5 h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />{b}</li>)}</ul></Section>
        </div>
      ),
    },
    {
      id: "related", label: "Related Fields", count: related.length, content: (
        <div className="space-y-6">
          <ul className="grid gap-3 md:grid-cols-2">{related.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-surface p-4"><Link href={r.href} className="font-medium hover:text-accent">{r.name}</Link><p className="mt-1 text-sm text-fg-muted">{relExpl.get(r.id)}</p>
              <Link href={`/compare?d=${d.slug},${r.href.split("/").pop()}`} className="mt-2 inline-block text-xs text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">Compare side by side →</Link></li>
          ))}</ul>
          <Section title="Also listed in categories"><EntityChips items={categories} /></Section>
          {principles.length > 0 && <Section title="Universal principles in this field"><EntityChips items={principles} /></Section>}
        </div>
      ),
    },
    {
      id: "references", label: "References", count: refs.length, content: (
        <div className="space-y-4">
          <VerificationBadge status={d.verificationStatus} showHelp />
          <ReferenceList refs={refs} />
          <p className="text-xs text-fg-subtle">Last reviewed {d.lastReviewed} · content version {d.contentVersion}. Reference existence is checked against Crossref by <code>npm run references:verify</code>.</p>
        </div>
      ),
    },
  ];

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@context": "https://schema.org", "@type": "DefinedTerm", name: d.name, alternateName: [d.acronym, ...d.aliases].filter(Boolean), description: d.summary, url: `${SITE_URL}/disciplines/${d.slug}`, inDefinedTermSet: { "@type": "DefinedTermSet", name: category?.name ?? "CSE Atlas" } })} />
      <header className="border-b border-border bg-bg-subtle/60 bg-grid">
        <Container className="py-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/categories", label: "Categories" }, ...(category ? [{ href: `/categories/${category.slug}`, label: category.name }] : []), { label: d.name }]} />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {category && <Link href={`/categories/${category.slug}`}><Badge className={cn(st.soft, st.text, "border-transparent")}><Icon name={category.icon} className="h-3 w-3" />{category.name}</Badge></Link>}
                <DifficultyBadge level={d.difficulty} />
                <VerificationBadge status={d.verificationStatus} />
              </div>
              <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{d.name}{d.acronym && <span className="ml-3 font-sans text-xl font-medium text-fg-subtle">{d.acronym}</span>}</h1>
              {d.aliases.length > 0 && <p className="mt-1 text-xs text-fg-subtle">Also known as: {d.aliases.join(" · ")}</p>}
              <p className="mt-3 text-lg text-fg-muted">{d.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <BookmarkButton id={d.id} name={d.name} href={`/disciplines/${d.slug}`} type="discipline" />
              <CompareLink slug={d.slug} />
              <ShareButton title={d.name} />
              <Link href={`/graph?focus=${d.id}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium hover:bg-surface-2"><Network className="h-3.5 w-3.5" />View graph</Link>
            </div>
          </div>
        </Container>
      </header>
      <Container className="py-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div className="min-w-0 space-y-10">
            <section aria-labelledby="simple-h" className="rounded-2xl border border-border bg-surface p-6">
              <h2 id="simple-h" className="text-xs font-semibold uppercase tracking-wider text-accent">In simple terms</h2>
              <p className="mt-2 text-[17px] leading-relaxed text-fg">{d.beginnerExplanation}</p>
            </section>
            <section aria-labelledby="do-h"><h2 id="do-h" className="mb-3 font-serif text-xl font-semibold">What can you do with this?</h2><CardGrid items={d.uses} /></section>
            <section aria-labelledby="solve-h"><h2 id="solve-h" className="mb-3 font-serif text-xl font-semibold">What problems does it solve?</h2><CardGrid items={d.problemsSolved} tone="problem" /></section>
            <section aria-labelledby="how-h"><h2 id="how-h" className="mb-3 font-serif text-xl font-semibold">How it works</h2>
              <FlowDiagram steps={[{ label: "Inputs", text: d.howItWorks.inputs }, { label: "Computational model", text: d.howItWorks.model }, { label: "Processing", text: d.howItWorks.processing }, { label: "Outputs", text: d.howItWorks.outputs }]} />
            </section>
            <Tabs tabs={tabs} />
          </div>
          <aside aria-label="Discipline context" className="lg:sticky lg:top-20 lg:self-start">
            <div className="hidden lg:block">{sidebar}</div>
            <details className="rounded-xl border border-border bg-surface p-4 lg:hidden"><summary className="cursor-pointer text-sm font-medium">Related disciplines, prerequisites, tools and industries</summary><div className="mt-4">{sidebar}</div></details>
          </aside>
        </div>
      </Container>
    </article>
  );
}

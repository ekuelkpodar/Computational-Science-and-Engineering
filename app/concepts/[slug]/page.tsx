import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404, referencesFor, jsonLd } from "@/lib/content/server";
import { Container, Badge } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { EquationBlock } from "@/components/shared/Equations";
import { ReferenceList } from "@/components/shared/References";
import { VerificationBadge, DifficultyBadge } from "@/components/shared/Status";
import { BookmarkButton, ShareButton } from "@/components/shared/Actions";
import { AlertTriangle } from "lucide-react";
import { SITE_URL } from "@/lib/site";

export async function generateStaticParams() {
  return (await getRepository().all("concepts")).map((c) => ({ slug: c.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getRepository().bySlug("concepts", (await params).slug);
  return c ? { title: c.name, description: c.plainDefinition } : { title: "Concept" };
}

export default async function ConceptPage({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getOr404("concepts", (await params).slug, "concept");
  const repo = getRepository();
  const [parents, related, industries, methods, refs, rels] = await Promise.all([
    repo.refs(c.parentDisciplineIds), repo.refs(c.relatedConceptIds), repo.refs(c.industryIds), repo.refs(c.methodIds), referencesFor(c.referenceIds), repo.relationships({ targetId: c.id, type: "RELATED_TO" }),
  ]);
  const backlinks = await repo.refs(rels.map((r) => r.sourceId).filter((id) => id.startsWith("concept-") && !c.relatedConceptIds.includes(id)));
  const blocks = [
    ["Scientific definition", c.scientificDefinition], ["Purpose", c.purpose], ["How it works", c.howItWorks], ["Why it matters", c.whyItMatters],
  ] as const;
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@context": "https://schema.org", "@type": "DefinedTerm", name: c.name, description: c.plainDefinition, url: `${SITE_URL}/concepts/${c.slug}` })} />
      <header className="border-b border-border bg-grid">
        <Container className="py-8">
          <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/concepts", label: "Concepts" }, ...(parents[0] ? [{ href: parents[0].href, label: parents[0].name }] : []), { label: c.name }]} />
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="mb-2 flex flex-wrap gap-2"><Badge tone="accent">{c.conceptType}</Badge><DifficultyBadge level={c.difficulty} /><VerificationBadge status={c.verificationStatus} /></div>
              <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{c.name}</h1>
              {c.aliases.length > 0 && <p className="mt-1 text-xs text-fg-subtle">Also known as: {c.aliases.join(" · ")}</p>}
              <p className="mt-3 text-lg text-fg-muted">{c.plainDefinition}</p>
            </div>
            <div className="flex gap-2"><BookmarkButton id={c.id} name={c.name} href={`/concepts/${c.slug}`} type="concept" /><ShareButton title={c.name} /></div>
          </div>
        </Container>
      </header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          {c.mathematicalRepresentation && <EquationBlock eq={c.mathematicalRepresentation} />}
          {blocks.map(([t, v]) => <Section key={t} title={t}><p className="text-[15px] leading-relaxed text-fg-muted">{v}</p></Section>)}
          <Section title="Practical example"><p className="rounded-xl border border-border bg-surface p-4 text-[15px] leading-relaxed">{c.example}</p></Section>
          {c.limitations && <Section title="Limitations and caveats"><p className="flex gap-2 text-[15px] leading-relaxed text-fg-muted"><AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-500" aria-hidden />{c.limitations}</p></Section>}
          <Section title="References"><ReferenceList refs={refs} /></Section>
        </div>
        <aside className="space-y-6">
          <Section title="Parent disciplines"><EntityChips items={parents} /></Section>
          <Section title="Related concepts"><EntityChips items={[...related, ...backlinks]} /></Section>
          <Section title="Methods"><EntityChips items={methods} /></Section>
          <Section title="Industry applications"><EntityChips items={industries} /></Section>
        </aside>
      </Container>
    </article>
  );
}

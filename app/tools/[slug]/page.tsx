import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { getOr404 } from "@/lib/content/server";
import { Container, Badge } from "@/components/ui/primitives";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EntityChips } from "@/components/shared/EntityChips";
import { Section } from "@/components/shared/Section";
import { BookmarkButton } from "@/components/shared/Actions";
import { ExternalLink } from "lucide-react";

export async function generateStaticParams() { return (await getRepository().all("tools")).map((t) => ({ slug: t.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = await getRepository().bySlug("tools", (await params).slug);
  return t ? { title: t.name, description: t.description } : { title: "Tool" };
}
export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const t = await getOr404("tools", (await params).slug);
  const repo = getRepository();
  const [disciplines, methods, industries, alternatives] = await Promise.all([repo.refs(t.disciplineIds), repo.refs(t.methodIds), repo.refs(t.industryIds), repo.refs(t.alternatives)]);
  const links = [["Website", t.website], ["Documentation", t.documentation], ["Repository", t.repository]].filter(([, u]) => u) as [string, string][];
  return (
    <article>
      <header className="border-b border-border bg-grid"><Container className="py-8">
        <Breadcrumbs items={[{ href: "/", label: "Home" }, { href: "/tools", label: "Software & Tools" }, { label: t.name }]} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="mb-2 flex flex-wrap gap-2"><Badge tone="accent">{t.kind}</Badge><Badge>{t.licenseType}</Badge><Badge tone={t.maintenance === "active" ? "success" : t.maintenance === "archived" ? "danger" : "muted"}>{t.maintenance}</Badge></div>
            <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{t.name}</h1>
            <p className="mt-3 text-lg text-fg-muted">{t.description}</p>
          </div>
          <BookmarkButton id={t.id} name={t.name} href={`/tools/${t.slug}`} type="tool" />
        </div>
      </Container></header>
      <Container className="grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="space-y-8">
          <Section title="Primary purpose"><p className="text-[15px] text-fg-muted">{t.purpose}</p></Section>
          {t.install && <Section title="Installation"><pre className="overflow-x-auto rounded-lg border border-border bg-surface-2 p-3 font-mono text-sm"><code>{t.install}</code></pre></Section>}
          <dl className="grid gap-4 rounded-xl border border-border bg-surface p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs uppercase text-fg-subtle">Languages</dt><dd>{t.languages.join(", ")}</dd></div>
            <div><dt className="text-xs uppercase text-fg-subtle">License</dt><dd>{t.license}</dd></div>
            <div><dt className="text-xs uppercase text-fg-subtle">Domain</dt><dd>{t.domain}</dd></div>
            <div><dt className="text-xs uppercase text-fg-subtle">Maintenance</dt><dd>{t.maintenance}</dd></div>
          </dl>
          {links.length > 0 && <Section title="Official links"><ul className="flex flex-wrap gap-3">{links.map(([l, u]) => <li key={l}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">{l}<ExternalLink className="h-3 w-3" aria-hidden /></a></li>)}</ul></Section>}
          <Section title="Applicable disciplines"><EntityChips items={disciplines} /></Section>
          {t.verificationNotes && <p className="text-xs text-fg-subtle">Verification: {t.verificationNotes}</p>}
        </div>
        <aside className="space-y-6">
          <Section title="Methods"><EntityChips items={methods} /></Section>
          <Section title="Industries"><EntityChips items={industries} /></Section>
          <Section title="Alternatives"><EntityChips items={alternatives} /></Section>
        </aside>
      </Container>
    </article>
  );
}

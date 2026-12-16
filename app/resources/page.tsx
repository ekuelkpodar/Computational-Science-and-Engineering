import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, SectionHeading, Card, Badge } from "@/components/ui/primitives";
import { ReferenceItem } from "@/components/shared/References";
import { hrefFor } from "@/lib/content/links";

export const metadata: Metadata = { title: "Research Resources", description: "Scientific references, public datasets and the proposed computational engines behind the atlas." };
const TYPE_ORDER = ["book", "article", "review", "report", "standard", "documentation", "course", "preprint", "website"];

export default async function ResourcesPage() {
  const repo = getRepository();
  const [refs, datasets, engines] = await Promise.all([repo.all("references"), repo.all("datasets"), repo.all("engines")]);
  const byType = new Map<string, typeof refs>();
  for (const r of [...refs].sort((a, b) => (a.authors[0] ?? a.title).localeCompare(b.authors[0] ?? b.title))) byType.set(r.type, [...(byType.get(r.type) ?? []), r]);
  const verified = refs.filter((r) => r.verification.status === "verified").length;
  const withDoi = refs.filter((r) => r.doi).length;
  return (
    <>
      <PageHeader eyebrow="Research Resources" title="References, datasets and engines" description={`${refs.length} distinct references cited across the atlas. ${withDoi} have DOIs, and ${verified} were matched against Crossref metadata by the automated existence check. A match confirms that a work exists with that title and year. It does not show that the work supports every sentence it is cited for; that needs expert review.`}>
        <nav aria-label="On this page" className="flex flex-wrap gap-2 text-sm">
          <a className="rounded-full border border-border px-3 py-1 hover:border-accent" href="#datasets">Datasets ({datasets.length})</a>
          <a className="rounded-full border border-border px-3 py-1 hover:border-accent" href="#engines">Engines ({engines.length})</a>
          {TYPE_ORDER.filter((t) => byType.has(t)).map((t) => <a key={t} className="rounded-full border border-border px-3 py-1 hover:border-accent" href={`#refs-${t}`}>{t} ({byType.get(t)!.length})</a>)}
        </nav>
      </PageHeader>
      <Container className="space-y-12 py-8">
        <section aria-labelledby="datasets">
          <SectionHeading id="datasets" title="Public and educational datasets" description="Each dataset lists its provider and access conditions. Always check the provider's current terms before you use it." />
          {datasets.length === 0 ? <p className="text-sm text-fg-subtle">No datasets recorded yet.</p> : (
            <div className="grid gap-3 md:grid-cols-2">
              {datasets.map((d) => (
                <Card key={d.id} id={d.slug} className="p-4">
                  <div className="flex flex-wrap items-center gap-2"><h3 className="font-medium text-fg">{d.url ? <a href={d.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">{d.name}</a> : d.name}</h3><Badge tone={d.access === "open" ? "success" : "warning"}>{d.access}</Badge>{d.license && <Badge tone="muted">{d.license}</Badge>}</div>
                  <p className="mt-1 text-xs text-fg-subtle">{d.provider} · {d.dataTypes.join(", ")}</p>
                  <p className="mt-2 text-sm text-fg-muted">{d.description}</p>
                  {d.disciplineIds.length > 0 && <p className="mt-2 text-xs text-fg-subtle">Used in: {d.disciplineIds.slice(0, 5).map((id, i) => <span key={id}>{i ? ", " : ""}<Link className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={hrefFor(id)}>{id.replace("discipline-", "").replace(/-/g, " ")}</Link></span>)}</p>}
                </Card>
              ))}
            </div>
          )}
        </section>
        <section aria-labelledby="engines">
          <SectionHeading id="engines" title="Computational engines (proposed)" description="Specifications of reusable engines that the wider ecosystem, including USDE, could implement. None of them is running in this application." action={<Link href="/engines" className="text-sm text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">All engine specifications →</Link>} />
          <div className="flex flex-wrap gap-2">{engines.map((e) => <Link key={e.id} href={`/engines#${e.slug}`} className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm hover:border-accent">{e.name}</Link>)}</div>
        </section>
        {TYPE_ORDER.filter((t) => byType.has(t)).map((t) => (
          <section key={t} aria-labelledby={`refs-${t}`}>
            <SectionHeading id={`refs-${t}`} title={`${t[0].toUpperCase()}${t.slice(1)}s`} description={`${byType.get(t)!.length} references`} />
            <ol className="space-y-2">{byType.get(t)!.map((r) => <ReferenceItem key={r.id} r={r} />)}</ol>
          </section>
        ))}
      </Container>
    </>
  );
}

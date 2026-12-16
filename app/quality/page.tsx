import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { snapshot } from "@/lib/repository/snapshot";
import { computeQuality } from "@/lib/content/quality";
import { PageHeader, Container, Card, SectionHeading, Badge } from "@/components/ui/primitives";
import { VerificationBadge } from "@/components/shared/Status";

export const metadata: Metadata = { title: "Content Quality", description: "Coverage, verification and completeness dashboard for the atlas content." };
export const dynamic = "force-static";
const pct = (n: number) => `${Math.round(n * 100)}%`;
const STATUSES = ["verified", "partially_verified", "pending_review", "needs_correction", "archived"];

export default async function QualityPage() {
  const kb = await snapshot(getRepository());
  const q = computeQuality(kb);
  const errors = q.buildIssues.filter((i) => i.level === "error");
  return (
    <>
      <PageHeader eyebrow="Transparency" title="Content quality dashboard" description="Live completeness and verification metrics, computed from the compiled knowledge base at build time. Every record starts as “pending review”. A record is marked “partially verified” once at least one of its references has been matched against Crossref. A record is “verified” only after expert review." />
      <Container className="space-y-10 py-8">
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Headline metrics">
          {[
            ["Taxonomy coverage", `${q.taxonomy.authored} / ${q.taxonomy.canonical}`, `${pct(q.taxonomy.coverage)} of canonical disciplines have full records`],
            ["References", String(q.refs.total), `${q.refs.withDoi} with DOI · ${q.refs.peerReviewed} peer-reviewed`],
            ["Crossref-matched", String(q.refs.verified), `${q.refs.notChecked} not yet checked · ${q.refs.unverified} unmatched`],
            ["Build issues", String(q.buildIssues.length), `${errors.length} records skipped because they failed validation`],
          ].map(([t, v, d]) => (
            <Card key={t} className="p-4"><div className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">{t}</div><div className="mt-1 text-2xl font-semibold text-fg">{v}</div><div className="mt-1 text-xs text-fg-muted">{d}</div></Card>
          ))}
        </section>

        <section aria-labelledby="status">
          <SectionHeading id="status" title="Verification status by collection" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border text-left text-fg-subtle"><th className="py-2 pr-4">Collection</th>{STATUSES.map((s) => <th key={s} className="py-2 pr-4"><VerificationBadge status={s} /></th>)}</tr></thead>
              <tbody>{Object.entries(q.status).map(([k, v]) => <tr key={k} className="border-b border-border/60"><td className="py-2 pr-4 font-medium capitalize text-fg">{k}</td>{STATUSES.map((s) => <td key={s} className="py-2 pr-4 tabular-nums text-fg-muted">{v[s] ?? 0}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="coverage">
          <SectionHeading id="coverage" title="Coverage by category" description="Canonical disciplines from the source taxonomy that have complete records. Reclassified items (for example Monte Carlo methods, which is now a method) are not counted here." />
          <div className="grid gap-2 md:grid-cols-2">
            {q.perCategory.map((c) => (
              <div key={c.id} className="rounded-lg border border-border bg-surface p-3">
                <div className="flex items-center justify-between gap-2 text-sm"><Link href={`/categories/${c.slug}`} className="font-medium text-fg hover:text-accent">{String(c.number).padStart(2, "0")} · {c.name}</Link><span className="tabular-nums text-fg-muted">{c.authored}/{c.expected}</span></div>
                <div className="mt-2 h-1.5 rounded-full bg-surface-2" role="img" aria-label={`${c.authored} of ${c.expected} disciplines authored`}><div className="h-1.5 rounded-full bg-accent" style={{ width: `${c.expected ? (100 * c.authored) / c.expected : 0}%` }} /></div>
                {!c.hasDefinition && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Category overview not yet written</p>}
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="gaps">
          <SectionHeading id="gaps" title={`Discipline records below target (${q.disciplineGaps.length})`} description="Checks for length targets, concept and industry minimums, equations and references. These are review prompts. They do not mean the record is wrong." />
          {q.disciplineGaps.length === 0 ? <p className="text-sm text-fg-muted">All discipline records meet the automated targets.</p> : (
            <details className="rounded-lg border border-border bg-surface p-3"><summary className="cursor-pointer text-sm font-medium">Show {q.disciplineGaps.length} records</summary>
              <ul className="mt-3 space-y-1 text-sm">{q.disciplineGaps.map((g) => <li key={g.id}><Link href={`/disciplines/${g.slug}`} className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">{g.name}</Link> <span className="text-fg-muted">— {g.gaps.join("; ")}</span></li>)}</ul>
            </details>
          )}
        </section>

        <section aria-labelledby="integrity" className="grid gap-4 md:grid-cols-2">
          <Card className="p-4"><h2 id="integrity" className="font-semibold text-fg">Graph integrity</h2>
            <ul className="mt-2 space-y-1 text-sm text-fg-muted">
              <li>Broken concept references: <Badge tone={q.brokenConceptRefs.length ? "warning" : "success"}>{q.brokenConceptRefs.length}</Badge></li>
              <li>Concepts with no parent discipline: <Badge tone={q.orphanConcepts.length ? "warning" : "success"}>{q.orphanConcepts.length}</Badge></li>
              <li>Tools not yet linked from any record: <Badge tone="muted">{q.unusedTools.length}</Badge></li>
              <li>Industries with fewer than 5 applications: <Badge tone={q.industriesThin.length ? "warning" : "success"}>{q.industriesThin.length}</Badge></li>
              <li>Relationships: <Badge tone="muted">{kb.relationships.length}</Badge></li>
            </ul>
          </Card>
          <Card className="p-4"><h2 className="font-semibold text-fg">Build issues</h2>
            {q.buildIssues.length === 0 ? <p className="mt-2 text-sm text-fg-muted">None.</p> : (
              <ul className="mt-2 max-h-72 space-y-1 overflow-auto text-xs text-fg-muted">{q.buildIssues.slice(0, 200).map((i, n) => <li key={n}><Badge tone={i.level === "error" ? "danger" : "warning"}>{i.level}</Badge> <code>{i.file}</code> {i.message}</li>)}</ul>
            )}
          </Card>
        </section>
        {q.taxonomy.missingDisciplines.length > 0 && (
          <section aria-labelledby="missing">
            <SectionHeading id="missing" title={`Taxonomy disciplines awaiting full records (${q.taxonomy.missingDisciplines.length})`} description="These names appear in the taxonomy and on their category pages, but their full discipline records have not been written yet." />
            <p className="text-sm leading-relaxed text-fg-muted">{q.taxonomy.missingDisciplines.map((id) => id.replace("discipline-", "").replace(/-/g, " ")).join(" · ")}</p>
          </section>
        )}
      </Container>
    </>
  );
}

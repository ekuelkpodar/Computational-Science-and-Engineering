import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";
import { groupStyle } from "@/lib/ui/groups";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Explore the Atlas", description: "The complete taxonomy: seven scientific groups, forty categories and every discipline, plus the import mapping of the source taxonomy." };

export default async function AtlasPage() {
  const repo = getRepository();
  const [groups, categories, disciplines, mapping] = await Promise.all([repo.all("groups"), repo.all("categories"), repo.all("disciplines"), repo.importMapping()]);
  const byId = new Map(disciplines.map((d) => [d.id, d]));
  const nonCanonical = mapping.filter((m) => m.resolution !== "canonical");
  return (
    <>
      <PageHeader eyebrow="Explore Atlas" title="The complete taxonomy" description={`Seven scientific groups → ${categories.length} categories → ${disciplines.length} disciplines. Expand any category to see its disciplines. This tree is the accessible list alternative to the knowledge graph.`}>
        <div className="flex flex-wrap gap-2 text-sm">
          {groups.map((g) => <a key={g.id} href={`#${g.id}`} className={cn("rounded-full border px-3 py-1", groupStyle(g.id).border, groupStyle(g.id).text)}>{g.name}</a>)}
        </div>
      </PageHeader>
      <Container className="space-y-12 py-8">
        {groups.map((g) => {
          const st = groupStyle(g.id);
          return (
            <section key={g.id} id={g.id} aria-labelledby={`${g.id}-title`} className="scroll-mt-20">
              <div className={cn("rounded-2xl border p-6", st.border, st.soft)}>
                <h2 id={`${g.id}-title`} className="flex items-center gap-2 font-serif text-2xl font-semibold"><Icon name={g.icon} className={cn("h-6 w-6", st.text)} />{g.name}</h2>
                <p className="mt-2 max-w-4xl text-fg-muted">{g.description || g.summary}</p>
                <p className="mt-2 text-xs text-fg-subtle">{g.categoryIds.length} categories · {g.disciplineCount} disciplines · {g.conceptCount} linked concepts</p>
              </div>
              <ul className="mt-4 space-y-2" aria-label={`${g.name} categories`}>
                {categories.filter((c) => c.groupId === g.id).map((c) => (
                  <li key={c.id}>
                    <details className="rounded-xl border border-border bg-surface">
                      <summary className="flex cursor-pointer items-center gap-3 px-4 py-3">
                        <Icon name={c.icon} className={cn("h-4 w-4", st.text)} />
                        <span className="font-mono text-xs text-fg-subtle">{String(c.number).padStart(2, "0")}</span>
                        <span className="flex-1 font-medium">{c.name}</span>
                        <Badge tone="muted">{c.disciplineIds.length}</Badge>
                      </summary>
                      <div className="border-t border-border px-4 py-3">
                        <p className="mb-3 text-sm text-fg-muted">{c.definition} <Link className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={`/categories/${c.slug}`}>Category page →</Link></p>
                        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                          {c.disciplineIds.map((id) => byId.get(id)).filter(Boolean).map((d) => d && (
                            <li key={d.id}><Link href={`/disciplines/${d.slug}`} className="text-sm hover:text-accent">{d.name}{d.primaryCategoryId !== c.id && <span className="text-xs text-fg-subtle"> (cross-listed)</span>}</Link></li>
                          ))}
                        </ul>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
        <section aria-labelledby="mapping-h">
          <h2 id="mapping-h" className="font-serif text-2xl font-semibold">Taxonomy import decisions</h2>
          <p className="mt-1 max-w-3xl text-sm text-fg-muted">All {mapping.length} items of the supplied taxonomy are accounted for. {mapping.length - nonCanonical.length} became canonical discipline records; the {nonCanonical.length} below were merged, aliased or reclassified with a documented reason.</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wider text-fg-subtle"><tr><th className="px-3 py-2">Source item</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Resolution</th><th className="px-3 py-2">Canonical record</th><th className="px-3 py-2">Reason</th></tr></thead>
              <tbody className="divide-y divide-border">{nonCanonical.map((m, i) => (
                <tr key={i}><td className="px-3 py-2">{m.sourceName}</td><td className="px-3 py-2 font-mono text-xs">{m.sourceCategory.replace("category-", "")}</td><td className="px-3 py-2"><Badge tone="muted">{m.resolution}</Badge></td><td className="px-3 py-2 font-mono text-xs"><Link className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={m.targetId.startsWith("method-") ? `/methods/${m.targetId.slice(7)}` : m.targetId.startsWith("algorithm-") ? "/methods/monte-carlo-simulation" : `/disciplines/${m.targetId.slice(11)}`}>{m.targetId}</Link></td><td className="px-3 py-2 text-xs text-fg-muted">{m.reason}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </section>
      </Container>
    </>
  );
}

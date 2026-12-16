import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Directory } from "@/components/directory/Directory";
import { facetOptions, type DirItem } from "@/components/directory/facets";

export const metadata: Metadata = { title: "Concepts", description: "Subconcepts, equations, quantities, models and phenomena of computational science." };

export default async function ConceptsPage() {
  const repo = getRepository();
  const [concepts, disciplines, groups, methods] = await Promise.all([repo.all("concepts"), repo.all("disciplines"), repo.all("groups"), repo.all("methods")]);
  const disc = new Map(disciplines.map((d) => [d.id, d]));
  const name = new Map<string, string>([...groups, ...methods].map((x) => [x.id, x.name]));
  const items: DirItem[] = concepts.map((c) => {
    const parents = c.parentDisciplineIds.map((p) => disc.get(p)).filter(Boolean);
    return {
      id: c.id, href: `/concepts/${c.slug}`, name: c.name, summary: c.plainDefinition,
      meta: parents.slice(0, 2).map((p) => p!.name).join(" · ") + (parents.length > 2 ? ` +${parents.length - 2}` : ""),
      badges: [c.conceptType, c.difficulty, ...(c.mathematicalRepresentation ? ["equation"] : [])],
      facets: { type: c.conceptType, difficulty: c.difficulty, group: [...new Set(parents.map((p) => p!.groupId))], method: c.methodIds, math: c.mathematicalRepresentation ? "yes" : "no" },
      sortKeys: { usage: c.parentDisciplineIds.length },
    };
  });
  return (
    <>
      <PageHeader eyebrow="Concepts" title="Concept explorer" description={`${concepts.length.toLocaleString("en-US")} canonical concepts. Each concept exists once and is shared by every discipline that uses it.`} />
      <Container className="py-8">
        <Directory testId="concepts" items={items} placeholder="Filter concepts…" pageSize={60}
          sorts={[{ key: "name", label: "A–Z" }, { key: "usage", label: "Most shared" }]}
          facets={[
            { key: "type", label: "Type", options: facetOptions(concepts, (c) => c.conceptType, (v) => v) },
            { key: "group", label: "Group", options: facetOptions(items, (i) => i.facets.group as string[], (v) => name.get(v) ?? v) },
            { key: "difficulty", label: "Difficulty", options: facetOptions(concepts, (c) => c.difficulty, (v) => v) },
            { key: "math", label: "Has equation", options: [{ value: "yes", label: "With equation" }, { value: "no", label: "Without equation" }] },
          ]} />
      </Container>
    </>
  );
}

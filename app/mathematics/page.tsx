import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Directory } from "@/components/directory/Directory";
import { facetOptions, type DirItem } from "@/components/directory/facets";

export const metadata: Metadata = { title: "Mathematical foundations", description: "The mathematics behind computational science." };
export default async function MathematicsPage() {
  const math = await getRepository().all("math");
  const items: DirItem[] = math.map((m) => ({ id: m.id, href: `/mathematics/${m.slug}`, name: m.name, summary: m.summary, meta: `${m.disciplineIds.length} disciplines · ${m.methodIds.length} methods`, badges: [m.difficulty], facets: { difficulty: m.difficulty }, sortKeys: { usage: m.disciplineIds.length } }));
  return (
    <>
      <PageHeader eyebrow="Mathematics" title="Mathematical foundations" description="The mathematical subjects that computational disciplines and methods depend on, with prerequisites and canonical equations." />
      <Container className="py-8"><Directory testId="math" items={items} sorts={[{ key: "usage", label: "Most used" }, { key: "name", label: "A–Z" }]} facets={[{ key: "difficulty", label: "Difficulty", options: facetOptions(math, (m) => m.difficulty, (v) => v) }]} /></Container>
    </>
  );
}

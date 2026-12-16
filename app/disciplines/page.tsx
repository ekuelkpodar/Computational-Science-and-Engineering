import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Directory } from "@/components/directory/Directory";
import { facetOptions, type DirItem } from "@/components/directory/facets";

export const metadata: Metadata = { title: "Disciplines", description: "Searchable directory of computational science and engineering disciplines." };

export default async function DisciplinesPage() {
  const repo = getRepository();
  const [disciplines, categories, groups, industries, methods] = await Promise.all([repo.all("disciplines"), repo.all("categories"), repo.all("groups"), repo.all("industries"), repo.all("methods")]);
  const name = new Map<string, string>([...categories, ...groups, ...industries, ...methods].map((x) => [x.id, x.name]));
  const items: DirItem[] = disciplines.map((d) => ({
    id: d.id, href: `/disciplines/${d.slug}`, name: d.acronym ? `${d.name} (${d.acronym})` : d.name, summary: d.summary,
    meta: name.get(d.primaryCategoryId), badges: [d.difficulty, ...d.aliases.slice(0, 1)],
    facets: { group: d.groupId, category: d.categoryIds, difficulty: d.difficulty, industry: d.industries.map((i) => i.id), method: d.methodIds },
    sortKeys: { connections: d.relatedDisciplines.length + d.conceptIds.length + d.industries.length, difficulty: ["beginner", "intermediate", "advanced", "expert"].indexOf(d.difficulty) },
  }));
  return (
    <>
      <PageHeader eyebrow="Disciplines" title="Computational disciplines" description={`${disciplines.length} disciplines across ${categories.length} major categories. Filter by scientific group, category, industry, method or difficulty — every filter is reflected in the URL so views can be shared.`} />
      <Container className="py-8">
        <Directory testId="disciplines" placeholder="Filter disciplines by name, acronym or keyword…" items={items}
          sorts={[{ key: "name", label: "Name" }, { key: "connections", label: "Most connected" }, { key: "difficulty", label: "Difficulty (hardest first)" }]}
          facets={[
            { key: "group", label: "Group", options: facetOptions(disciplines, (d) => d.groupId, (v) => name.get(v) ?? v) },
            { key: "category", label: "Category", options: facetOptions(disciplines, (d) => d.categoryIds, (v) => name.get(v) ?? v) },
            { key: "industry", label: "Industry", options: facetOptions(disciplines, (d) => d.industries.map((i) => i.id), (v) => name.get(v) ?? v) },
            { key: "method", label: "Method", options: facetOptions(disciplines, (d) => d.methodIds, (v) => name.get(v) ?? v) },
            { key: "difficulty", label: "Difficulty", options: facetOptions(disciplines, (d) => d.difficulty, (v) => v) },
          ]} />
      </Container>
    </>
  );
}

import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Directory } from "@/components/directory/Directory";
import { facetOptions, type DirItem } from "@/components/directory/facets";

export const metadata: Metadata = { title: "Projects", description: "Educational computational science project ideas with implementation outlines." };
export default async function ProjectsPage() {
  const repo = getRepository();
  const [projects, groups, disciplines, methods] = await Promise.all([repo.all("projects"), repo.all("groups"), repo.all("disciplines"), repo.all("methods")]);
  const dg = new Map(disciplines.map((d) => [d.id, d.groupId]));
  const name = new Map<string, string>([...groups, ...methods].map((x) => [x.id, x.name]));
  const order = ["beginner", "intermediate", "advanced", "expert"];
  const items: DirItem[] = projects.map((p) => ({ id: p.id, href: `/projects/${p.slug}`, name: p.title, summary: p.description, meta: `${p.difficulty} · ${p.effort}`, badges: [p.difficulty], facets: { difficulty: p.difficulty, group: [...new Set(p.disciplineIds.map((d) => dg.get(d)).filter((x): x is string => Boolean(x)))], method: p.methodIds }, sortKeys: { difficulty: -order.indexOf(p.difficulty) } }));
  return (
    <>
      <PageHeader eyebrow="Project explorer" title="Educational projects" description={`${projects.length} safe, scientifically sound project ideas — from beginner simulations to research-grade analyses — each with a problem statement, implementation outline, datasets, metrics and extensions.`} />
      <Container className="py-8">
        <Directory testId="projects" items={items} sorts={[{ key: "name", label: "A–Z" }, { key: "difficulty", label: "Easiest first" }]} facets={[
          { key: "difficulty", label: "Difficulty", options: facetOptions(projects, (p) => p.difficulty, (v) => v) },
          { key: "group", label: "Group", options: facetOptions(items, (i) => i.facets.group as string[], (v) => name.get(v) ?? v) },
          { key: "method", label: "Method", options: facetOptions(projects, (p) => p.methodIds, (v) => name.get(v) ?? v) },
        ]} />
      </Container>
    </>
  );
}

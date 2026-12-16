import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Directory } from "@/components/directory/Directory";
import { facetOptions, type DirItem } from "@/components/directory/facets";
import { titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "Software & Tools", description: "Directory of Python packages, scientific software, languages, standards and platforms for computational science." };
export default async function ToolsPage() {
  const repo = getRepository();
  const [tools, methods] = await Promise.all([repo.all("tools"), repo.all("methods")]);
  const name = new Map(methods.map((m) => [m.id, m.name]));
  const items: DirItem[] = tools.map((t) => ({
    id: t.id, href: `/tools/${t.slug}`, name: t.name, summary: t.description, meta: `${t.kind} · ${t.license}`, badges: [t.licenseType, ...t.languages.slice(0, 2), ...(t.maintenance !== "active" ? [t.maintenance] : [])],
    facets: { kind: t.kind, domain: t.domain, license: t.licenseType, language: t.languages, method: t.methodIds, maintenance: t.maintenance },
    sortKeys: { disciplines: t.disciplineIds.length },
  }));
  return (
    <>
      <PageHeader eyebrow="Software & Tools" title="Software and Python package directory" description={`${tools.length} tools: ${tools.filter((t) => t.kind === "python-package").length} Python packages plus libraries, standalone software, programming languages, standards and computing platforms. Package names, licenses and URLs were checked against PyPI and official sites where possible; see each record's verification notes.`} />
      <Container className="py-8">
        <Directory testId="tools" items={items} placeholder="Filter tools…" sorts={[{ key: "name", label: "A–Z" }, { key: "disciplines", label: "Most disciplines" }]}
          facets={[
            { key: "kind", label: "Type", options: facetOptions(tools, (t) => t.kind, (v) => v) },
            { key: "domain", label: "Domain", options: facetOptions(tools, (t) => t.domain, (v) => titleCase(v.replace(/-/g, " "))) },
            { key: "license", label: "License", options: facetOptions(tools, (t) => t.licenseType, (v) => v) },
            { key: "language", label: "Language", options: facetOptions(tools, (t) => t.languages, (v) => v) },
            { key: "method", label: "Method", options: facetOptions(tools, (t) => t.methodIds, (v) => name.get(v) ?? v) },
          ]} />
      </Container>
    </>
  );
}

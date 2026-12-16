import type { Metadata } from "next";
import { Suspense } from "react";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { SearchResults } from "@/components/search/SearchResults";

export const metadata: Metadata = { title: "Search", description: "Fuzzy, synonym-aware search across disciplines, concepts, methods, industries, problems, tools and projects." };
export default async function SearchPage() {
  const repo = getRepository();
  const [groups, methods, industries] = await Promise.all([repo.all("groups"), repo.all("methods"), repo.all("industries")]);
  return (
    <>
      <PageHeader eyebrow="Search" title="Search the atlas" description="Matching is fuzzy, works on prefixes, and expands synonyms and acronyms (CFD, ABM, PDE, ML and more). Filter results by type, scientific group, difficulty, method or industry." />
      <Container className="py-8">
        <Suspense fallback={<p className="text-fg-subtle">Loading search…</p>}>
          <SearchResults groups={groups.map((g) => ({ id: g.id, name: g.name }))} methods={methods.map((m) => ({ id: m.id, name: m.name }))} industries={industries.map((i) => ({ id: i.id, name: i.name }))} />
        </Suspense>
      </Container>
    </>
  );
}

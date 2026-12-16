import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Container } from "@/components/ui/primitives";
import GraphLoader from "@/components/graph/GraphLoader";

export const metadata: Metadata = { title: "Knowledge Graph", description: "Interactive graph of disciplines, concepts, methods, industries, problems and tools." };
export default function GraphPage() {
  return (
    <>
      <PageHeader eyebrow="Knowledge Graph" title="Interactive knowledge graph" description="Explore typed, explained relationships between categories, disciplines, concepts, methods, mathematics, industries, problems, tools and principles. Views start with a readable overview and load more progressively; every view has a list alternative." />
      <Container className="py-6"><Suspense fallback={<p className="text-fg-subtle">Loading…</p>}><GraphLoader /></Suspense></Container>
    </>
  );
}

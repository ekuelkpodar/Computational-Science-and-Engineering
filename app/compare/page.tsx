import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { Suspense } from "react";
import { PageHeader, Container } from "@/components/ui/primitives";
import { ComparePicker } from "@/components/comparison/ComparePicker";
import { CompareView } from "@/components/comparison/CompareView";

export const metadata: Metadata = { title: "Compare disciplines", description: "Compare two to four computational disciplines side by side." };

const EXAMPLES: [string, string][] = [
  ["computational-physics", "computational-quantum-chemistry"], ["computational-molecular-biology", "bioinformatics"], ["computational-finance", "computational-economics"],
  ["computational-network-science", "computational-graph-theory"], ["machine-learning", "scientific-machine-learning"], ["computational-neuroscience", "deep-learning"], ["computational-complexity-theory", "computational-complexity-science"],
];

export default async function ComparePage() {
  const all = await getRepository().all("disciplines");
  const options = all.map((d) => ({ slug: d.slug, name: d.name })).sort((a, b) => a.name.localeCompare(b.name));
  const nameOf = new Map(all.map((d) => [d.slug, d.name]));
  const exampleNames = Object.fromEntries(EXAMPLES.flat().filter((s) => nameOf.has(s)).map((s) => [s, nameOf.get(s)!]));
  return (
    <>
      <PageHeader eyebrow="Compare" title="Discipline comparison" description="Select two to four disciplines to compare definitions, systems studied, mathematics, data, methods, software, industries, difficulty, careers and limitations — with an overlap visualization.">
        <Suspense><ComparePicker options={options} /></Suspense>
      </PageHeader>
      <Container className="py-8">
        <Suspense><CompareView examples={EXAMPLES} exampleNames={exampleNames} /></Suspense>
      </Container>
    </>
  );
}

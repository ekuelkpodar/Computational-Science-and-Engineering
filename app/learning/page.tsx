import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";
import { DifficultyBadge } from "@/components/shared/Status";

export const metadata: Metadata = { title: "Learning Paths", description: "Structured, trackable learning paths through computational science and engineering." };
export default async function LearningPage() {
  const paths = await getRepository().all("paths");
  return (
    <>
      <PageHeader eyebrow="Learning paths" title="Structured learning paths" description={`${paths.length} ordered roadmaps with objectives, prerequisites, books, courses, exercises and projects. Progress is tracked locally in your browser — no account required.`} />
      <Container className="py-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="paths-grid">
          {[...paths].sort((a, b) => a.number - b.number).map((p) => (
            <li key={p.id}><Link href={`/learning/${p.slug}`} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:border-accent">
              <span className="flex items-center gap-2 font-semibold"><Icon name={p.icon} className="h-4 w-4 text-teal" />{p.title}</span>
              <span className="mt-2 line-clamp-3 text-sm text-fg-muted">{p.description}</span>
              <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-3"><DifficultyBadge level={p.difficulty} /><Badge tone="muted">{p.steps.length} steps</Badge></span>
            </Link></li>
          ))}
        </ul>
      </Container>
    </>
  );
}

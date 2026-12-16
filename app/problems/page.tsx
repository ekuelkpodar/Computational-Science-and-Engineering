import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { ProblemFinder } from "@/components/problems/ProblemFinder";
import { hrefFor } from "@/lib/content/links";
import { titleCase } from "@/lib/utils";

export const metadata: Metadata = { title: "What problem are you trying to solve?", description: "Problem-first discovery: describe a real-world problem and find the computational disciplines, methods, algorithms and tools that address it." };

export default async function ProblemsPage() {
  const repo = getRepository();
  const [problems, disciplines, methods] = await Promise.all([repo.all("problems"), repo.all("disciplines"), repo.all("methods")]);
  const names: Record<string, { name: string; href: string }> = {};
  for (const x of [...disciplines, ...methods]) names[x.id] = { name: x.name, href: hrefFor(x.id) };
  const compact = problems.map(({ id, slug, title, theme, synonyms, keywords, description, approaches, algorithms, disciplineIds, methodIds }) => ({ id, slug, title, theme, synonyms, keywords, description, approaches, algorithms, disciplineIds, methodIds }));
  const themes = [...new Set(problems.map((p) => p.theme))].sort();
  return (
    <>
      <PageHeader eyebrow="Problem-first discovery" title="What problem are you trying to solve?" description={`Describe your goal in plain language. ${problems.length} problem records are matched deterministically using structured relationships, synonyms, keywords and relevance scoring — no external AI service — and every recommendation is explained.`}>
        <ProblemFinder problems={compact} names={names} />
      </PageHeader>
      <Container className="py-10">
        <h2 className="mb-4 font-serif text-2xl font-semibold">Browse problems by theme</h2>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {themes.map((t) => (
            <section key={t} aria-labelledby={`th-${t}`} className="rounded-xl border border-border bg-surface p-4">
              <h3 id={`th-${t}`} className="mb-2 font-semibold">{titleCase(t.replace(/-/g, " ")).replace(/^Ai\b/, "AI")}</h3>
              <ul className="space-y-1 text-sm">{problems.filter((p) => p.theme === t).map((p) => <li key={p.id}><Link href={`/problems/${p.slug}`} className="text-fg-muted hover:text-accent">{p.title}</Link></li>)}</ul>
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}

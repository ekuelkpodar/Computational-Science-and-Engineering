import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";
import { groupStyle } from "@/lib/ui/groups";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Categories", description: "The 40 major categories of computational science and engineering." };

export default async function CategoriesPage() {
  const repo = getRepository();
  const [groups, categories] = await Promise.all([repo.all("groups"), repo.all("categories")]);
  return (
    <>
      <PageHeader eyebrow="Taxonomy" title="Forty major categories" description="Stable navigation groups for the atlas. Each category lists its disciplines, mathematical foundations, methods, industries and applications." />
      <Container className="space-y-12 py-8">
        {groups.map((g) => {
          const st = groupStyle(g.id);
          return (
            <section key={g.id} aria-labelledby={`${g.id}-h`}>
              <h2 id={`${g.id}-h`} className="mb-3 flex items-center gap-2 font-serif text-xl font-semibold"><span className={cn("h-2.5 w-2.5 rounded-full", st.dot)} aria-hidden />{g.name}</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="category-grid">
                {categories.filter((c) => c.groupId === g.id).map((c) => (
                  <Card key={c.id} className="p-4">
                    <div className="flex items-center gap-2"><Icon name={c.icon} className={cn("h-4 w-4", st.text)} /><span className="font-mono text-xs text-fg-subtle">{String(c.number).padStart(2, "0")}</span></div>
                    <h3 className="mt-1 font-semibold"><Link href={`/categories/${c.slug}`} className="hover:text-accent">{c.name}</Link></h3>
                    <p className="mt-1 line-clamp-3 text-sm text-fg-muted">{c.definition}</p>
                    <p className="mt-2 text-xs text-fg-subtle">{c.disciplineIds.length} disciplines · {c.conceptCount} concepts</p>
                  </Card>
                ))}
              </div>
            </section>
          );
        })}
      </Container>
    </>
  );
}

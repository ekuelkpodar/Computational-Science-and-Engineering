import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";

export const metadata: Metadata = { title: "Industries", description: "Discover which computational disciplines apply to each industry — and why." };
export default async function IndustriesPage() {
  const industries = await getRepository().all("industries");
  return (
    <>
      <PageHeader eyebrow="Industry Explorer" title="Industries" description={`${industries.length} industries. Each one maps disciplines to concrete applications, with the method, inputs, outputs and tools — and an explanation of why the discipline matters there.`} />
      <Container className="py-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="industry-grid">
          {industries.map((i) => (
            <li key={i.id} id={i.id}>
              <Link href={`/industries/${i.slug}`} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:border-accent">
                <span className="flex items-center gap-2 font-semibold"><Icon name={i.icon} className="h-4 w-4 text-amber-600 dark:text-amber-400" />{i.name}</span>
                <span className="mt-2 line-clamp-3 text-sm text-fg-muted">{i.overview}</span>
                <span className="mt-auto pt-3 text-xs text-fg-subtle">{i.applicationIds.length} applications · {i.disciplineIds.length} disciplines</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}

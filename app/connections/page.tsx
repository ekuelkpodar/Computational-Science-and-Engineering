import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";

export const metadata: Metadata = { title: "Apply Anywhere — cross-disciplinary principles", description: "How a single mathematical or computational concept applies across physics, biology, finance, social science and engineering — and where the analogy breaks down." };
export default async function ConnectionsPage() {
  const principles = await getRepository().all("principles");
  return (
    <>
      <PageHeader eyebrow="Apply-Anywhere Explorer" title="One principle, many disciplines" description="The same mathematics often describes very different systems: heat spreading through metal, rumors through a social network and prices through a market. Each principle below shows what is modeled in every domain, what the shared properties are — and exactly where the analogy breaks down. Similar equations do not imply identical mechanisms." />
      <Container className="py-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="principles-grid">
          {principles.map((p) => (
            <li key={p.id}><Link href={`/connections/${p.slug}`} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:border-accent">
              <span className="flex items-center gap-2 font-semibold"><Icon name={p.icon} className="h-4 w-4 text-violet" />{p.name}</span>
              <span className="mt-2 line-clamp-3 text-sm text-fg-muted">{p.summary}</span>
              <span className="mt-auto flex flex-wrap gap-1 pt-3">{p.applications.map((a) => <Badge key={a.domain + a.title} tone="muted">{a.domain}</Badge>)}</span>
            </Link></li>
          ))}
        </ul>
      </Container>
    </>
  );
}

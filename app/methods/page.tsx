import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";

export const metadata: Metadata = { title: "Methods Explorer", description: "The universal library of computational method families and their algorithms." };

export default async function MethodsPage() {
  const methods = await getRepository().all("methods");
  return (
    <>
      <PageHeader eyebrow="Methods Explorer" title="Universal computational methods" description={`${methods.length} method families expanded into ${methods.reduce((s, m) => s + m.techniques.length, 0)} specific algorithms and techniques. Open a method to see when to use it, when not to, and every discipline that relies on it.`} />
      <Container className="py-8">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" data-testid="methods-grid">
          {methods.map((m) => (
            <li key={m.id} id={m.id}>
              <Link href={`/methods/${m.slug}`} className="flex h-full flex-col rounded-xl border border-border bg-surface p-4 hover:border-accent">
                <span className="flex items-center gap-2"><Icon name={m.icon} className="h-4 w-4 text-violet" /><span className="font-mono text-xs text-fg-subtle">{String(m.number).padStart(2, "0")}</span><span className="font-semibold">{m.name}</span></span>
                <span className="mt-2 line-clamp-3 text-sm text-fg-muted">{m.definition}</span>
                <span className="mt-auto flex flex-wrap gap-1 pt-3">{m.techniques.slice(0, 4).map((t) => <Badge key={t.id} tone="muted">{t.name}</Badge>)}</span>
                <span className="mt-2 text-xs text-fg-subtle">{m.disciplineIds.length} disciplines · {m.techniques.length} techniques</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}

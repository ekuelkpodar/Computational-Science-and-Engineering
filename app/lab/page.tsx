import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Container, Badge } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";
import { MathTex } from "@/components/shared/Math";
import { DEMOS } from "@/lib/simulations/demos";

export const metadata: Metadata = { title: "Interactive Lab", description: "Browser-based scientific demonstrations built on real mathematical models." };
export default function LabPage() {
  return (
    <>
      <PageHeader eyebrow="Interactive Lab" title="Scientific demonstrations" description={`${DEMOS.length} lightweight simulations running real mathematics in your browser — numerical integrators, stochastic simulations, graph algorithms and optimizers. Every implementation is validated against known results by automated tests.`} />
      <Container className="py-8">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="lab-grid">
          {DEMOS.map((d) => (
            <li key={d.slug}><Link href={`/lab/${d.slug}`} className="flex h-full flex-col rounded-xl border border-border bg-surface p-5 hover:border-accent">
              <span className="flex items-center gap-2 font-semibold"><Icon name={d.icon} className="h-5 w-5 text-teal" />{d.title}</span>
              <span className="mt-2 text-sm text-fg-muted">{d.summary}</span>
              <span className="mt-3 overflow-x-auto text-sm"><MathTex tex={d.model.latex[0]} /></span>
              <span className="mt-auto flex flex-wrap gap-1 pt-3">{d.parameters.slice(0, 3).map((p) => <Badge key={p.name} tone="muted">{p.name}</Badge>)}</span>
            </Link></li>
          ))}
        </ul>
      </Container>
    </>
  );
}

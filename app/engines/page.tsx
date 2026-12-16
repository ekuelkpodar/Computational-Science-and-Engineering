import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Card, Badge, List } from "@/components/ui/primitives";
import { EntityChips } from "@/components/shared/EntityChips";

export const metadata: Metadata = { title: "Computational Engines", description: "Proposed computational engine specifications for the wider ecosystem." };
export default async function EnginesPage() {
  const repo = getRepository();
  const engines = await repo.all("engines");
  const refsById = new Map((await repo.refs([...new Set(engines.flatMap((e) => [...e.methodIds, ...e.disciplineIds]))])).map((r) => [r.id, r]));
  return (
    <>
      <PageHeader eyebrow="Ecosystem" title="Computational engines" description={`${engines.length} engine specifications. Each one describes a reusable computational service: its inputs, outputs, methods and how it should be validated. They are proposals for USDE and other ecosystem projects. The atlas does not run any of them, and every one is labelled with its status.`} />
      <Container className="grid gap-4 py-8 lg:grid-cols-2">
        {engines.map((e) => (
          <Card key={e.id} id={e.slug} className="scroll-mt-24 p-5">
            <div className="flex items-center justify-between gap-2"><h2 className="font-serif text-xl font-semibold text-fg">{e.name}</h2><Badge tone="warning">{e.status}</Badge></div>
            <p className="mt-2 text-sm text-fg">{e.purpose}</p>
            <p className="mt-2 text-sm text-fg-muted">{e.description}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Inputs</h3><List items={e.inputs} /></div>
              <div><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Outputs</h3><List items={e.outputs} /></div>
              <div><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Model families</h3><List items={e.modelFamilies} /></div>
              <div><h3 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">Validation requirements</h3><List items={e.validationRequirements} /></div>
            </div>
            <p className="mt-3 text-sm text-fg-muted"><span className="font-medium text-fg">Compute: </span>{e.computationalRequirements}</p>
            <div className="mt-3"><EntityChips items={e.methodIds.map((id) => refsById.get(id)).filter((x) => !!x)} /></div>
            {e.disciplineIds.length > 0 && <div className="mt-2"><EntityChips items={e.disciplineIds.slice(0, 12).map((id) => refsById.get(id)).filter((x) => !!x)} /></div>}
          </Card>
        ))}
      </Container>
    </>
  );
}

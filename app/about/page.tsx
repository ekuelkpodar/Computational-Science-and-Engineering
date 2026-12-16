import type { Metadata } from "next";
import Link from "next/link";
import { getRepository } from "@/lib/repository";
import { PageHeader, Container, Card } from "@/components/ui/primitives";

import { STATIC_SITE, withBase } from "@/lib/base-path";

/** The static GitHub Pages build has no server, so developer links point at the pre-built export files. */
const API = STATIC_SITE
  ? { index: withBase("/data/exports/cse-atlas.json"), jsonld: withBase("/data/exports/cse-atlas.jsonld"), graphml: withBase("/data/exports/cse-atlas.graphml") }
  : { index: "/api/v1", jsonld: "/api/v1/export?format=jsonld", graphml: "/api/v1/export?format=graphml" };

export const metadata: Metadata = { title: "About", description: "Mission, methodology, verification policy and ecosystem role of the Computational Science & Engineering Atlas." };
export default async function AboutPage() {
  const s = await getRepository().statistics();
  const prose = "space-y-4 text-base leading-relaxed text-fg-muted [&_h2]:mt-10 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-fg [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2";
  return (
    <>
      <PageHeader eyebrow="About" title="About the CSE Atlas" description="An open, structured map of the computational sciences: what each field studies, how it computes, where it is used and how its fields connect." />
      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_18rem]">
        <article className={prose}>
          <p>The Computational Science &amp; Engineering Atlas was founded by <strong className="text-fg">Ekue Kpodar</strong>. It is the educational and knowledge layer of a wider ecosystem of projects, including Complexity Atlas, USDE and UNDE. The atlas stands on its own: none of those projects is needed to run or use it. They can read its knowledge through the <a href={API.index}>versioned read-only API</a> and the downloadable datasets.</p>
          <h2>What the atlas contains</h2>
          <p>It currently holds {s.counts.disciplines} disciplines, {s.counts.concepts} concepts, {s.counts.methods} method families ({s.counts.algorithms} techniques), {s.counts.mathematics} mathematical foundations, {s.counts.industries} industries, {s.counts.applications} applications, {s.counts.problems} problems, {s.counts.tools} tools, {s.counts.projects} projects, {s.counts.learningPaths} learning paths and {s.counts.relationships.toLocaleString()} explained relationships. These counts are computed live from the data.</p>
          <h2>Methodology</h2>
          <p>The structure comes from a 40-category taxonomy in seven scientific groups. When the same field appeared under several categories, it was merged into one canonical record and the other categories were kept as cross-listings. Items that are really methods rather than disciplines, such as Monte Carlo methods and system dynamics, were reclassified and kept. The <Link href="/atlas#import-mapping">import mapping</Link> lists every one of these decisions.</p>
          <p>Each record was written individually for its subject. Every link between a discipline and an industry, and every relationship in the knowledge graph, carries a plain-language explanation of why it exists. The problem finder recommends disciplines and methods with a transparent, deterministic keyword-matching algorithm. It calls no external AI service and shows the reasons for each match.</p>
          <h2>Verification policy</h2>
          <p>We do not invent sources. References are standard textbooks and peer-reviewed papers. DOIs are included only when they are known. An automated script checks whether each cited work exists by comparing it against Crossref metadata. Every record shows one of five statuses: <em>Verified</em>, <em>Partially verified</em>, <em>Pending review</em>, <em>Needs correction</em> or <em>Archived</em>. Nearly all content is currently pending expert review, and the <Link href="/quality">quality dashboard</Link> shows the exact numbers. Treat the atlas as an orientation tool, not as an authoritative scientific source.</p>
          <h2>Open data and integration</h2>
          <p>All content is available as JSON, CSV, JSON-LD, GraphML, Markdown and RDF/Turtle through {STATIC_SITE ? <a href={API.index}>downloadable exports</a> : <a href={API.index}>/api/v1</a>}. Proposed <Link href="/engines">computational engines</Link> are documented as specifications that USDE and other projects could implement.</p>
          <h2>Accessibility</h2>
          <p>The atlas targets WCAG 2.2 AA. Every feature works from the keyboard, the interface respects reduced-motion settings, the knowledge graph has a list alternative, and the dark and light themes both meet contrast requirements.</p>
        </article>
        <aside className="space-y-3">
          <Card className="p-4 text-sm"><h2 className="font-semibold text-fg">For developers</h2><ul className="mt-2 space-y-1 text-fg-muted"><li><a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={API.index}>{STATIC_SITE ? "Full dataset (JSON)" : "API index & OpenAPI"}</a></li><li><a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={API.jsonld}>JSON-LD export</a></li><li><a className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" href={API.graphml}>GraphML export</a></li></ul></Card>
          <Card className="p-4 text-sm"><h2 className="font-semibold text-fg">Data mode</h2><p className="mt-1 text-fg-muted">This deployment runs in <strong className="text-fg">{getRepository().mode}</strong> mode.</p></Card>
        </aside>
      </Container>
    </>
  );
}

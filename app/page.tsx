import Link from "next/link";
import { ArrowRight, Shuffle, FlaskConical, Network, Search as SearchIcon } from "lucide-react";
import { getRepository } from "@/lib/repository";
import { SearchTrigger } from "@/components/search/CommandPalette";
import { Container, SectionHeading, ButtonLink, Badge, Card } from "@/components/ui/primitives";
import { Icon } from "@/components/shared/Icon";
import { groupStyle } from "@/lib/ui/groups";
import { DEMOS } from "@/lib/simulations/demos";
import { cn } from "@/lib/utils";

export const dynamic = "force-static";

export default async function HomePage() {
  const repo = getRepository();
  const [stats, groups, categories, disciplines, industries, problems, methods, paths, principles, concepts] = await Promise.all([
    repo.statistics(), repo.all("groups"), repo.all("categories"), repo.all("disciplines"), repo.all("industries"), repo.all("problems"),
    repo.all("methods"), repo.all("paths"), repo.all("principles"), repo.all("concepts"),
  ]);
  const c = stats.counts;
  const statTiles = [
    { label: "Major categories", value: c.categories, href: "/categories" },
    { label: "Disciplines", value: c.disciplines, href: "/disciplines" },
    { label: "Concepts", value: c.concepts, href: "/concepts" },
    { label: "Methods", value: c.methods, href: "/methods" },
    { label: "Industries", value: c.industries, href: "/industries" },
    { label: "Applications", value: c.applications, href: "/industries" },
    { label: "Software tools", value: c.tools, href: "/tools" },
    { label: "Relationships", value: c.relationships, href: "/graph" },
  ];
  const discName = new Map(disciplines.map((d) => [d.id, d.name]));
  const featuredProblems = ["problem-optimize-delivery-routes", "problem-predict-future-demand", "problem-understand-information-propagation", "problem-model-cascading-failures", "problem-detect-unusual-transactions", "problem-simulate-traffic-congestion", "problem-discover-equations-from-data", "problem-identify-influential-network-nodes"];
  const shownProblems = [...featuredProblems.map((id) => problems.find((p) => p.id === id)).filter(Boolean), ...problems].filter((p, i, a) => p && a.indexOf(p) === i).slice(0, 8);
  const topIndustries = [...industries].sort((a, b) => b.disciplineIds.length - a.disciplineIds.length).slice(0, 12);
  const popularMethods = [...methods].sort((a, b) => b.disciplineIds.length - a.disciplineIds.length).slice(0, 8);
  const featuredPrinciples = ["principle-diffusion", "principle-feedback", "principle-emergence", "principle-synchronization", "principle-phase-transitions", "principle-optimization"].map((id) => principles.find((p) => p.id === id)).filter(Boolean).concat(principles).filter((p, i, a) => a.indexOf(p) === i).slice(0, 6);
  const recentConcepts = [...concepts].filter((x) => x.mathematicalRepresentation).slice(0, 8);

  return (
    <>
      {/* Hero */}
      <section className="border-b border-border bg-grid">
        <Container className="py-12 sm:py-16">
          <div className="max-w-3xl">
            <span className="mb-4 inline-block rounded-md bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent" data-testid="hero-eyebrow">An interactive encyclopedia of computational science &amp; engineering</span>
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-fg sm:text-5xl">Explore the Computational Sciences</h1>
            <p className="mt-4 text-lg text-fg-muted">Discover how mathematics, algorithms, simulation and artificial intelligence are used to understand the world and solve problems across science, engineering and industry.</p>
            <div className="mt-6 max-w-2xl"><SearchTrigger variant="hero" /></div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-fg-subtle">
              <span>Try:</span>
              {[["Optimize truck deliveries", "/problems?q=How%20do%20I%20optimize%20truck%20deliveries%3F"], ["Simulate airflow", "/search?q=simulate%20airflow"], ["Network science", "/disciplines/computational-network-science"], ["Monte Carlo", "/methods/monte-carlo-simulation"]].map(([l, h]) => (
                <Link key={h} href={h} className="rounded-md border border-border bg-surface px-2 py-0.5 hover:border-accent hover:text-accent">{l}</Link>
              ))}
            </div>
          </div>
          <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-4 lg:grid-cols-8" data-testid="live-stats">
            {statTiles.map((s) => (
              <div key={s.label} className="relative bg-surface px-4 py-3 hover:bg-surface-2">
                <dt className="text-xs text-fg-subtle"><Link href={s.href} className="after:absolute after:inset-0">{s.label}</Link></dt>
                <dd className="font-mono text-2xl font-semibold tabular-nums text-fg">{s.value.toLocaleString("en-US")}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-fg-subtle">Counts are computed from the knowledge base at build time ({new Date(stats.generatedAt).toISOString().slice(0, 10)}).</p>
        </Container>
      </section>

      <Container className="space-y-16 py-12">
        {/* Seven groups */}
        <section aria-labelledby="groups-h">
          <SectionHeading id="groups-h" title="Seven scientific groups" description="The atlas is organized into seven groups and forty major categories. Disciplines can belong to several categories through relationships." action={<ButtonLink href="/atlas" size="sm">Explore the full atlas <ArrowRight className="h-3.5 w-3.5" /></ButtonLink>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {groups.map((g) => {
              const st = groupStyle(g.id);
              return (
                <Link key={g.id} href={`/atlas#${g.id}`} className={cn("group rounded-xl border p-4 transition hover:shadow-sm", st.border, st.soft)}>
                  <Icon name={g.icon} className={cn("h-5 w-5", st.text)} />
                  <h3 className="mt-2 text-sm font-semibold leading-snug text-fg">{g.name}</h3>
                  <p className="mt-1 text-xs text-fg-muted">{g.categoryIds.length} categories · {g.disciplineCount} disciplines</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 40 categories */}
        <section aria-labelledby="cats-h">
          <SectionHeading id="cats-h" title="Forty major categories" description="From computational mathematics to security and resilience." action={<ButtonLink href="/categories" size="sm">All categories</ButtonLink>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="category-grid">
            {categories.map((cat) => {
              const st = groupStyle(cat.groupId);
              return (
                <Card key={cat.id} className="flex flex-col p-4">
                  <div className="flex items-start gap-3">
                    <span className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", st.soft, st.text)}><Icon name={cat.icon} className="h-4.5 w-4.5" /></span>
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] text-fg-subtle">{String(cat.number).padStart(2, "0")}</p>
                      <h3 className="text-sm font-semibold leading-snug"><Link href={`/categories/${cat.slug}`} className="hover:text-accent">{cat.name}</Link></h3>
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs text-fg-muted">{cat.definition || "Category overview is being written."}</p>
                  {cat.applications.length > 0 && <p className="mt-2 line-clamp-1 text-xs text-fg-subtle">e.g. {cat.applications.slice(0, 2).join("; ")}</p>}
                  <div className="mt-auto flex items-center justify-between pt-3 text-xs text-fg-subtle">
                    <span>{cat.disciplineIds.length} disciplines · {cat.conceptCount} concepts</span>
                    <Link href={`/categories/${cat.slug}`} className="font-medium text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent" aria-label={`Explore ${cat.name}`}>Explore →</Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Problem-first */}
        <section aria-labelledby="prob-h" className="rounded-2xl border border-border bg-bg-subtle p-6 sm:p-8">
          <SectionHeading id="prob-h" title="What problem are you trying to solve?" description="Start from a real-world problem and discover which disciplines, methods, algorithms and tools apply — with an explanation of every recommendation." action={<ButtonLink href="/problems" variant="primary" size="sm"><SearchIcon className="h-3.5 w-3.5" />Open the problem finder</ButtonLink>} />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {shownProblems.map((p) => p && (
              <Link key={p.id} href={`/problems/${p.slug}`} className="rounded-lg border border-border bg-surface p-3 hover:border-accent">
                <p className="text-sm font-medium text-fg">{p.title}</p>
                <p className="mt-1 line-clamp-1 text-xs text-fg-subtle">{p.disciplineIds.slice(0, 2).map((d) => discName.get(d)).filter(Boolean).join(" · ")}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Industries */}
        <section aria-labelledby="ind-h">
          <SectionHeading id="ind-h" title="Industry explorer" description="Select an industry to see which computational disciplines apply — and why." action={<ButtonLink href="/industries" size="sm">All {industries.length} industries</ButtonLink>} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {topIndustries.map((i) => (
              <Link key={i.id} href={`/industries/${i.slug}`} className="flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 hover:border-accent">
                <Icon name={i.icon} className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{i.name}</span><span className="block text-[11px] text-fg-subtle">{i.disciplineIds.length} disciplines</span></span>
              </Link>
            ))}
          </div>
        </section>

        {/* Demos */}
        <section aria-labelledby="lab-h">
          <SectionHeading id="lab-h" title="Interactive scientific demonstrations" description="Real mathematical models running in your browser — change the parameters and watch the system respond." action={<ButtonLink href="/lab" size="sm"><FlaskConical className="h-3.5 w-3.5" />Open the lab</ButtonLink>} />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DEMOS.slice(0, 8).map((d) => (
              <Link key={d.slug} href={`/lab/${d.slug}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent">
                <Icon name={d.icon} className="h-5 w-5 text-teal" />
                <h3 className="mt-2 text-sm font-semibold">{d.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{d.summary}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Apply anywhere */}
        <section aria-labelledby="conn-h">
          <SectionHeading id="conn-h" title="Cross-disciplinary connections" description="The same mathematical idea appears in physics, finance, ecology and social science — but similar equations do not imply identical mechanisms." action={<ButtonLink href="/connections" size="sm"><Network className="h-3.5 w-3.5" />Apply-anywhere explorer</ButtonLink>} />
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {featuredPrinciples.map((p) => p && (
              <Link key={p.id} href={`/connections/${p.slug}`} className="rounded-xl border border-border bg-surface p-4 hover:border-accent">
                <div className="flex items-center gap-2"><Icon name={p.icon} className="h-4 w-4 text-violet" /><h3 className="text-sm font-semibold">{p.name}</h3></div>
                <p className="mt-1.5 line-clamp-2 text-xs text-fg-muted">{p.summary}</p>
                <div className="mt-2 flex flex-wrap gap-1">{p.applications.slice(0, 5).map((a) => <Badge key={a.domain + a.title} tone="muted">{a.domain}</Badge>)}</div>
              </Link>
            ))}
          </div>
        </section>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Methods */}
          <section aria-labelledby="meth-h">
            <SectionHeading id="meth-h" title="Popular computational methods" action={<ButtonLink href="/methods" size="sm">Methods explorer</ButtonLink>} />
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {popularMethods.map((m) => (
                <li key={m.id}><Link href={`/methods/${m.slug}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
                  <Icon name={m.icon} className="h-4 w-4 text-violet" /><span className="flex-1 text-sm font-medium">{m.name}</span><span className="text-xs text-fg-subtle">{m.disciplineIds.length} disciplines</span>
                </Link></li>
              ))}
            </ul>
          </section>
          {/* Learning paths */}
          <section aria-labelledby="path-h">
            <SectionHeading id="path-h" title="Featured learning paths" action={<ButtonLink href="/learning" size="sm">All paths</ButtonLink>} />
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {paths.slice(0, 8).map((p) => (
                <li key={p.id}><Link href={`/learning/${p.slug}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-2">
                  <Icon name={p.icon} className="h-4 w-4 text-teal" /><span className="flex-1 text-sm font-medium">{p.title}</span><span className="text-xs text-fg-subtle">{p.steps.length} steps · {p.estimatedEffort}</span>
                </Link></li>
              ))}
            </ul>
          </section>
        </div>

        {/* Concepts + random */}
        <section aria-labelledby="conc-h">
          <SectionHeading id="conc-h" title="Recently reviewed concepts" description="Concepts with mathematical representations, most recently added to the knowledge base." action={
            <div className="flex gap-2"><ButtonLink href="/random" size="sm" variant="primary" prefetch={false}><Shuffle className="h-3.5 w-3.5" />Random discipline</ButtonLink><ButtonLink href="/concepts" size="sm">All concepts</ButtonLink></div>
          } />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {recentConcepts.map((x) => (
              <Link key={x.id} href={`/concepts/${x.slug}`} className="rounded-lg border border-border bg-surface p-3 hover:border-accent">
                <p className="text-sm font-medium">{x.name}</p>
                <p className="mt-1 line-clamp-2 text-xs text-fg-muted">{x.plainDefinition}</p>
              </Link>
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}

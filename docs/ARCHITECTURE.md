# Architecture

```
content/**.json ──(Zod validation)──► scripts/generate/build-content.ts
                                         │  derive relationships + explanations
                                         │  dedupe references, merge Crossref results
                                         ▼
          generated/kb.json  ·  public/data/search-docs.json  ·  public/data/graph.json  ·  kb-stats.json
                 │                              │                          │
       lib/repository (static)          client MiniSearch           Cytoscape explorer
       lib/repository (postgres) ◄── db:seed                                
                 │
     Server Components (app/**/page.tsx)  ·  Route Handlers (app/api/v1/**)
```

## Layers

| Layer | Location | Responsibility |
|---|---|---|
| Schemas | `schemas/index.ts` | Zod definitions for all entities, relationship types and verification statuses |
| Validation | `lib/validation/rules.ts`, `scripts/validate/*` | Per-record checks: schema, placeholders, references, length guidance. Cross-file checks: duplicates, cycles |
| Build | `scripts/generate/build-content.ts` | Compiles the knowledge base, derives typed and explained relationships, resolves aliases and drops dangling edges |
| Repository | `lib/repository/{types,static,postgres,snapshot}.ts` | `AtlasRepository` interface: `all`, `bySlug`, `byId`, `refs`, `relationships`, `statistics`, `resolveAlias` and more. `DATA_MODE` selects static or postgres |
| Domain logic | `lib/search`, `lib/recommendations`, `lib/graph`, `lib/content/{quality,statistics}`, `lib/export` | Search engine, problem matcher, graph algorithms, metrics, serializers |
| UI | `app/`, `components/` | Server components render records. Client components handle interactivity: directory filters with URL state, the command palette, graph, compare picker, lab demos, bookmarks and progress |
| Client state | `lib/store/user-store.ts` | Zustand persisted to `localStorage`: bookmarks, progress, comparisons, recent searches. Nothing is sent to a server |
| Simulations | `lib/simulations/*`, `components/demonstrations/*` | Pure, tested numerical kernels. Heavy loops run in Web Workers (`lib/simulations/workers`) with a synchronous fallback |

## Rendering strategy
- Detail pages use `generateStaticParams` and are pre-rendered at build time (about 3,400 pages). The `/compare`, `/search` and `/random` routes are dynamic.
- The search index (`search-docs.json`) and the graph (`graph.json`) are fetched lazily, only when the palette or graph is opened, so they stay out of the initial page load.
- Cytoscape and the demo components are loaded with dynamic `import()`.
- Equations are rendered with KaTeX on the server, so no math JavaScript ships to the client.

## Why JSON + a repository interface
Content stays reviewable in git diffs. It can be deployed with no database. It can be loaded into PostgreSQL unchanged (`db:seed`) for projects that need SQL access. Pages depend only on the interface, never on where the data is stored.

## Accessibility and performance
- Skip link, landmarks, WAI-ARIA tabs and dialogs, visible focus, a reduced-motion stylesheet, and a list alternative to the graph.
- Colour tokens are tested by axe in both themes. System font stacks mean no web-font downloads.

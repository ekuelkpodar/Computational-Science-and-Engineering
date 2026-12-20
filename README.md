# Computational Science & Engineering Atlas

## 🌐 [View the live site →](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/)

**https://ekuelkpodar.github.io/Computational-Science-and-Engineering/**: the full atlas as a static site on GitHub Pages, updated automatically on every push to `main`. The read-only API needs the server or Docker version; see [DEPLOYMENT](docs/DEPLOYMENT.md#github-pages-static-site).

**Explore the computational sciences.** The atlas is an open, structured and searchable map of the computational sciences. For each field it covers what the field studies, the mathematics and methods it relies on, the software it uses, where it is applied, and how it connects to other fields.

Founded by **Ekue Kpodar**. The atlas is the educational and knowledge layer of a wider ecosystem that includes Complexity Atlas, USDE and UNDE. It works entirely on its own. Other projects read its knowledge through a versioned read-only API and downloadable datasets (see [USDE_INTEGRATION](docs/USDE_INTEGRATION.md)).

> **Status of the content.** All records were written individually and validated automatically. Almost all of them are still **pending expert review**. References are real textbooks and papers, and DOIs are included only when known. An automated Crossref check confirms that cited works exist. It does not confirm that a work supports every claim it is cited for. The `/quality` page and [CONTENT_QUALITY_REPORT](docs/CONTENT_QUALITY_REPORT.md) give the current numbers.

## Screenshots

<p align="center"><a href="https://ekuelkpodar.github.io/Computational-Science-and-Engineering/"><img src="docs/screenshots/home.png" alt="Home page: 'Explore the Computational Sciences' with search and live counts of categories, disciplines, concepts, methods, industries, applications, tools and relationships" width="100%"></a></p>

| | |
|---|---|
| **[Discipline page](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/disciplines/computational-fluid-dynamics/)**<br><img src="docs/screenshots/discipline-cfd.png" alt="Computational fluid dynamics discipline page" width="100%"> | **[Knowledge graph](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/graph/)** (dark theme)<br><img src="docs/screenshots/graph.png" alt="Interactive knowledge graph with view selector, node-type filters and legend" width="100%"> |
| **[Problem finder](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/problems/)**<br><img src="docs/screenshots/problem-finder.png" alt="Problem finder: 'What problem are you trying to solve?' with example problems grouped by theme" width="100%"> | **[Compare disciplines](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/compare/?d=computational-finance,computational-economics)**<br><img src="docs/screenshots/compare.png" alt="Side-by-side comparison of computational finance and computational economics" width="100%"> |
| **[Interactive lab](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/lab/)**<br><img src="docs/screenshots/lab.png" alt="Interactive lab listing 12 browser simulations with their equations" width="100%"> | **[Apply-Anywhere explorer](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/connections/)**<br><img src="docs/screenshots/apply-anywhere.png" alt="Apply-Anywhere explorer of universal computational principles" width="100%"> |
| **[Quality dashboard](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/quality/)**<br><img src="docs/screenshots/quality.png" alt="Content quality and verification dashboard" width="100%"> | **Dark theme**<br><img src="docs/screenshots/home-dark.png" alt="Home page in the dark navy theme" width="100%"> |

<p align="center"><img src="docs/screenshots/home-mobile.png" alt="Home page on a phone" width="260"><br><em>On a phone</em></p>

## What's inside

| Area | Route | Notes |
|---|---|---|
| Home | `/` | Live statistics computed from data, plus the search hero and featured content |
| Atlas | `/atlas` | 7 scientific groups → 40 categories → disciplines, with the full import mapping |
| Categories / Disciplines | `/categories`, `/disciplines/[slug]` | Tabbed discipline pages: overview, concepts, maths, methods, applications, industries, software, projects, related fields and references |
| Concepts | `/concepts/[slug]` | Shared subconcepts with equations rendered in KaTeX |
| Methods | `/methods/[slug]` | 40 universal method families and their techniques |
| Mathematics | `/mathematics/[slug]` | Mathematical foundations |
| Industries | `/industries/[slug]` | Industry explorer with applications; every discipline link explains *why* |
| Problems | `/problems` | Problem-first finder: deterministic matcher that explains each recommendation |
| Apply Anywhere | `/connections` | Universal principles such as feedback, diffusion and networks, traced across disciplines |
| Knowledge graph | `/graph` | Cytoscape explorer: 10 views, progressive loading, shortest path, edge explanations, PNG/JSON/GraphML export, list view |
| Compare | `/compare?d=a,b` | Side-by-side comparison of disciplines with overlap measures |
| Tools | `/tools/[slug]` | Software and Python package directory with licenses and verification notes |
| Learning / Projects | `/learning`, `/projects` | Trackable learning paths and project ideas |
| Interactive lab | `/lab/[slug]` | 12 live simulations; heavy computation runs in Web Workers |
| Search | `/search`, ⌘K / Ctrl+K | Fuzzy, prefix, synonym- and acronym-aware search with facets |
| Resources / Engines / Quality | `/resources`, `/engines`, `/quality` | References, datasets, proposed engines and the quality dashboard |
| Bookmarks | `/bookmarks` | Local-only bookmarks, comparisons and progress, with JSON export and import |
| API | `/api/v1` | Read-only, paginated and filterable; OpenAPI at `/api/v1/openapi.json`; exports in CSV, JSON, JSON-LD, GraphML, Markdown and Turtle |

## Quick start

To browse the atlas, open the [live site](https://ekuelkpodar.github.io/Computational-Science-and-Engineering/); nothing needs installing. To run it locally:

```bash
npm install
npm run dev            # builds content, then starts http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

No database or paid services are needed. The default **static mode** reads the compiled JSON knowledge base. **PostgreSQL mode** uses the same repository interface; see [SETUP](docs/SETUP.md).

## Scripts

| Command | Purpose |
|---|---|
| `npm run content:build` | Compile `content/**.json` into `generated/kb.json` and `public/data/*` |
| `npm run content:validate` | Strict validation: schemas, placeholders, duplicates, broken references, cycles, relationship checks |
| `npm run content:report` | Write `docs/CONTENT_QUALITY_REPORT.md`, `docs/CONTENT_PROGRESS.md` and the resumable `content/progress.json` |
| `npm run content:export` | Write every export format to `exports/` |
| `npm run references:verify` | Crossref existence check of references (resumable) |
| `npm run lint` / `typecheck` / `test` / `test:e2e` | Quality gates ([TESTING](docs/TESTING.md)) |
| `npm run db:migrate` / `db:seed` | PostgreSQL mode |

## Documentation

[Implementation plan](docs/IMPLEMENTATION_PLAN.md) · [Architecture](docs/ARCHITECTURE.md) · [Taxonomy](docs/TAXONOMY.md) · [Data model](docs/DATA_MODEL.md) · [Knowledge graph](docs/KNOWLEDGE_GRAPH.md) · [Content guidelines](docs/CONTENT_GUIDELINES.md) · [Content progress](docs/CONTENT_PROGRESS.md) · [Quality report](docs/CONTENT_QUALITY_REPORT.md) · [Scientific references](docs/SCIENTIFIC_REFERENCES.md) · [API](docs/API.md) · [Setup](docs/SETUP.md) · [Deployment](docs/DEPLOYMENT.md) · [Contributing](docs/CONTRIBUTING.md) · [Testing](docs/TESTING.md) · [Roadmap](docs/ROADMAP.md) · [USDE integration](docs/USDE_INTEGRATION.md)

## Tech stack

Next.js (App Router, TypeScript) · Tailwind CSS · shadcn-style owned UI primitives · Lucide · KaTeX · Cytoscape.js · MiniSearch · Zod · Zustand · Vitest · Playwright + axe-core · PostgreSQL (optional) · Docker · GitHub Actions.

## License

Code: MIT. Content: CC BY 4.0, with attribution to the CSE Atlas. Cited works remain the property of their authors and publishers.

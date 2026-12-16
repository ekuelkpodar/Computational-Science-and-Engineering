# Testing

| Layer | Command | What it covers |
|---|---|---|
| Lint | `npm run lint` | ESLint flat config (Next core-web-vitals and TypeScript), including the React Compiler hook rules |
| Types | `npm run typecheck` | `tsc --noEmit` in strict mode, including scripts and tests |
| Unit | `npm test` | Search engine (acronyms, fuzzy, prefix, synonyms, ranking, highlighting); problem matcher (determinism, explanations, stemming); graph algorithms (BFS shortest path, GraphML validity); API list queries (pagination, filtering, sorting, sparse fields); CSV escaping; 12 simulation kernels and demo components |
| Content integrity | `npm test` (`tests/content`) | 7 groups and 40 categories; unique IDs and slugs; every relationship has existing endpoints and an explanation; every industry link explains why; no duplicated discipline text; no placeholders; DOI format; no automatically "verified" records; computed statistics; alias targets |
| Repository contract | `npm test` (`tests/integration`) | The same assertions for static mode and, with `DATA_MODE=postgres`, PostgreSQL |
| Content validation | `npm run content:validate` | Schemas, references, duplicates, cycles, relationship rules, registry coverage |
| End-to-end | `npm run test:e2e` (after `npm run build`) | Home statistics match the API; navigation; discipline tabs and references; directory filters with URL state; alias redirect; 404; Ctrl+K search; search page; problem finder; compare; graph list view; bookmarks; learning progress; dark-mode persistence; lab; API and exports; mobile navigation and overflow |
| Accessibility | `tests/e2e/accessibility.spec.ts` | axe-core WCAG 2.0, 2.1 and 2.2 A/AA on 20 routes, dark-mode contrast and the skip link |

Playwright runs against `next start` on port 3210 with traces off. Use `--trace on` to debug a failure.

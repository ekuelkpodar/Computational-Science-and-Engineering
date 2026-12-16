# Implementation Plan

This is a concise plan for building the CSE Atlas. It was written first and then kept up to date as the work progressed. Status: ✅ done · ⏳ partial.

## Phase 0: Inspection ✅
The repository held only a README. Decision: initialize a complete Next.js App Router application, with no external services and static JSON as the default data source.

## Phase 1: Foundations ✅
- Next.js (App Router, TypeScript strict) with Tailwind v4, owned shadcn-style primitives and Lucide.
- A design system with tokens for light (near-white) and dark (deep navy) themes, accents (blue, teal, violet) and seven group colours.
- Zod schemas for every entity (`schemas/index.ts`). These schemas are the single source of truth for the data model.
- A repository abstraction (`lib/repository`) with static and PostgreSQL implementations behind one interface.

## Phase 2: Taxonomy import ✅
- The supplied 40-category taxonomy is transcribed verbatim to `content/taxonomy/source-taxonomy.md`.
- `scripts/import/parse-taxonomy.ts` deduplicates repeated items into canonical disciplines with cross-listings. It applies the aliases, reclassifications and primary-category overrides in `reclassification.json` and records every decision in the import mapping.

## Phase 3: Content pipeline ✅
- Records are JSON under `content/`: one file per record, or arrays grouped by theme. Registries of methods, industries, tools, mathematics and engines provide fixed IDs, so authors can work in parallel.
- `content:build` validates the records, derives relationships with explanations, deduplicates references, merges reference verification results and compiles the knowledge base, search index and graph.
- `content:validate` runs strict checks. `content:report` writes the progress and quality reports.

## Phase 4: Content authoring ⏳ (ongoing)
- Each record was written individually against `docs/CONTENT_GUIDELINES.md` by a team of author agents, one batch of categories each, with every file validated as it was written.
- Coverage against the minimums is tracked in `docs/CONTENT_PROGRESS.md`. Expert review is the next stage (see ROADMAP).

## Phase 5: Application ✅
Pages: home, atlas, categories, disciplines, concepts, methods, mathematics, industries, problems, connections, graph, compare, tools, learning, projects, lab, search, resources, engines, quality, bookmarks and about. The API lives under `/api/v1`, with exports and OpenAPI.

## Phase 6: Interactive features ✅
Command palette search, the problem matcher, a Cytoscape graph explorer, the comparison tool, 12 lab simulations using Web Workers, local bookmarks and progress tracking, and export/import.

## Phase 7: Quality ✅
ESLint, TypeScript, Vitest (unit, content integrity, repository contract), Playwright end-to-end tests with axe-core accessibility checks, Docker and GitHub Actions.

## Phase 8: Documentation and reporting ✅
All documents in `docs/`. The reports are regenerated from data.

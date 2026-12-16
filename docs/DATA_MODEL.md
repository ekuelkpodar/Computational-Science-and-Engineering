# Data Model

Every entity is defined with Zod in `schemas/index.ts`. Those schemas are the authoritative definition, so field-level details live there. Derived fields (marked *derived*) are added by `content:build` and never authored by hand.

## IDs and slugs
- IDs take the form `<type>-<slug>`, for example `discipline-computational-fluid-dynamics` or `method-monte-carlo-simulation`. Categories use `category-NN`.
- Slugs are URL segments. Old or alias slugs are stored in `kb.aliases` and redirect permanently.
- Registries (`content/registry/*.json`) fix the IDs of methods, industries, tools, mathematics and engines, so content written in parallel stays consistent.

## Entities

| Entity | Key fields | Derived |
|---|---|---|
| **Group** (7) | name, summary, description, categoryIds, colour | disciplineCount, conceptCount |
| **Category** (40) | number, name, slug, groupId, definition, introduction, keywords, applications, methodIds, industryIds, references | disciplineIds, primaryDisciplineIds, conceptCount, referenceIds |
| **Discipline** | name, acronym, aliases, primaryCategoryId, categoryIds, summary (15–30 words), beginnerExplanation (50–100), technicalExplanation (100–200), studies, uses, problemsSolved, buildIdeas, inputs/outputs, howItWorks{inputs, model, processing, outputs}, conceptIds, mathematicalFoundationIds, algorithms, models, methodIds, **industries[{id, explanation}]**, applications, toolIds, datasets, **relatedDisciplines[{id, explanation}]**, prerequisites, prerequisiteIds, limitations, difficulty, careers, computationalRequirements, learningResources, references, equations, engineIds | groupId, referenceIds, applicationIds, problemIds, projectIds, principleIds, datasetIds |
| **Concept** | name, conceptType, parentDisciplineIds, plainDefinition, scientificDefinition, purpose, howItWorks, whyItMatters, example, mathematicalRepresentation (LaTeX), limitations, related ids, references | referenceIds |
| **Method** (40) | number, name, definition, purpose, howItWorks, inputs/outputs, assumptions, strengths, limitations, equations, techniques[] (each an **Algorithm**), toolIds, industryIds, mathematicalFoundationIds, references | disciplineIds, problemIds |
| **MathFoundation** | name, summary, keyIdeas, equations, difficulty | disciplineIds, methodIds |
| **Industry** (60) | name, overview, challenges, dataTypes, applications[] (each an **Application** with disciplineId, explanation, method, inputs, outputs, tools) | applicationIds, disciplineIds, problemIds |
| **Problem** | title, theme, description, synonyms, keywords, approaches, algorithms, disciplineIds, methodIds, toolIds, industryIds, dataRequired, outputs, exampleProject | — |
| **Tool** | name, kind (python-package, library, framework, software, language, standard, platform), domain, languages, license, licenseType, maintenance, install, website, repository, docs, verificationNotes | — |
| **Dataset** | name, provider, dataTypes, url, license, access | — |
| **Project** | title, description, problemStatement, learningOutcomes, difficulty, ids, datasets, steps, expectedResults, metrics, extensions, industryRelevance, effort | — |
| **LearningPath** | title, audience, objectives, steps[{id, title, description, estimatedHours, links}], difficulty | referenceIds |
| **Principle** | name, summary, examples[{disciplineId, howItAppears}], mathematicalCore | — |
| **Engine** | name, status (`proposed`), purpose, description, inputs, outputs, methodIds, modelFamilies, validationRequirements, computationalRequirements | disciplineIds |
| **Reference** *derived* | title, authors, year, type, venue, publisher, doi, url, peerReviewed | id = `ref-<sha1(key)>`, verification{status, checkedAt, matchedDoi, score, note}, citedBy |
| **Relationship** | id, sourceId, targetId, relationshipType, explanation, sourceReferenceIds, verificationStatus | derived (bool) |

## Metadata on every authored record
`keywords`, `verificationStatus` (`verified` · `partially_verified` · `pending_review` · `needs_correction` · `archived`), `lastReviewed` (ISO date) and `contentVersion`.

Automated checks never set `verified`. `partially_verified` means that at least one cited reference was matched in Crossref.

## Relationship types (24)
`IS_A, PART_OF, SUBFIELD_OF, USES_METHOD, USES_ALGORITHM, USES_MODEL, BASED_ON, APPLIED_IN, SOLVES, ADDRESSES, IMPLEMENTED_BY, REQUIRES, PRODUCES, RELATED_TO, EXTENDS, SPECIALIZES, DEPENDS_ON, SIMILAR_TO, PREREQUISITE_OF, SUPPORTED_BY, VALIDATED_BY, HAS_APPLICATION, HAS_LIMITATION, SHARES_PRINCIPLE_WITH`.
Every relationship carries a human-readable `explanation`. See [KNOWLEDGE_GRAPH](KNOWLEDGE_GRAPH.md).

## PostgreSQL mapping
`database/migrations/001_init.sql` defines three tables:
- `entities(collection, id, slug, sort_key, name, verification_status, data jsonb)`, with indexes on collection/slug and a GIN index on `data`
- `relationships(id, source_id, target_id, relationship_type, explanation, verification_status, derived, data)`
- `kb_meta(key, value jsonb)`, which holds statistics, aliases, the import mapping and build issues

Both modes use the same JSON documents.

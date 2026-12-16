# Content Guidelines

These rules apply to every record in `content/`. Schemas live in `schemas/index.ts`;
the validator is `npm run content:validate`. Authors can check individual files with:

```bash
npx tsx scripts/validate/check-files.ts content/disciplines/category-19/computational-fluid-dynamics.json
npx tsx scripts/validate/check-files.ts content/concepts            # a whole directory
```

## 1. Voice and quality

* **Original, specific writing.** Every explanation must describe the *specific* scientific purpose
  of the subject. Never produce text by substituting a name into a generic template
  (e.g. "X uses computation to study X"). If two records read alike with names swapped, rewrite one.
* **Beginner first, expert second.** `beginnerExplanation` assumes no advanced mathematics and uses
  a concrete everyday example. `technicalExplanation` names the actual equations, models, algorithms
  and numerical issues a researcher would recognise.
* **Honest limitations.** Each limitation should be a real, field-specific weakness (model-form error,
  data scarcity, identifiability, computational cost, validation difficulty, ethical risk…).
* **No placeholders**: no "lorem ipsum", "TBD", "TODO", "...", "[insert". No empty required arrays.
* **No fabricated facts.** No invented statistics, market sizes, percentages or dates. If a number is
  not a well-established physical constant or textbook value, leave it out.
* **Plain UTF-8**, typographic en-dashes are fine. LaTeX in `latex` fields uses JSON-escaped
  backslashes (`"\\frac{a}{b}"`).
* American English spelling.

### Length targets (disciplines)
| Field | Target |
|---|---|
| `summary` | one sentence, 15–30 words |
| `beginnerExplanation` | 50–100 words |
| `technicalExplanation` | 100–200 words |
| `uses`, `problemsSolved`, `applications` | 3–6 concrete items |
| `conceptIds` | 3–15 (typically 4–8) |
| `relatedDisciplines` | 3–8, each with a one-sentence explanation of the relationship |
| `industries` | 2–8, each explaining **why** the discipline is valuable to that industry |

## 2. References — never fabricate

* Cite only works you are **certain exist**: classic textbooks, seminal papers, major review articles,
  official documentation. 1–4 references per discipline is plenty.
* Include `doi` **only** if you are confident it is exact; otherwise omit it. The pipeline
  (`npm run references:verify`) checks every reference against Crossref and records whether it
  could be matched. Unmatched references are shown as *unverified* in the UI.
* Include `url` only for stable official sites you are certain of (e.g. `https://www.openfoam.com/`,
  `https://numpy.org/doc/`, `https://ocw.mit.edu/`). Never guess deep links.
* `peerReviewed: true` only for journal/conference papers; `type: "preprint"` for arXiv-only works.
* `verificationStatus` is always `"pending_review"` for newly written content. Only the reference
  verification pipeline or a human reviewer upgrades it.

## 3. IDs and cross-references

All IDs are `<prefix>-<slug>`; slugs are lowercase kebab-case and the ID must end with the slug.

| Prefix | Where valid IDs come from |
|---|---|
| `category-NN` | `content/taxonomy/taxonomy.json` (`category-01` … `category-40`) |
| `discipline-*` | `content/taxonomy/taxonomy.json` → `disciplines[].id` (603 canonical disciplines) |
| `method-*` | `content/registry/methods.json` (40 method families) |
| `industry-*` | `content/registry/industries.json` (60 industries) |
| `tool-*` | `content/registry/tools.json` |
| `math-*` | `content/registry/mathematics.json` |
| `engine-*` | `content/registry/engines.json` (proposed computational engines) |
| `concept-*` | files in `content/concepts/` — create them or reference existing ones |
| `algorithm-*` | technique IDs inside method records |
| `principle-*` | files in `content/principles/` |

**Never invent a registry ID.** If the perfect tool/method/industry is not in the registry, choose the
closest existing one or omit it.

### Concepts are canonical and shared
A concept (e.g. *Monte Carlo simulation*, *Reynolds number*, *centrality*) exists **once** in
`content/concepts/<slug>.json` and is referenced from every discipline that uses it.

* Slug convention: singular noun phrase, no "computational" prefix, no acronyms unless the acronym
  is the common name: `reynolds-number`, `navier-stokes-equations`, `degree-centrality`,
  `density-functional-theory`, `value-at-risk`, `hidden-markov-model`.
* Before creating a concept, check `ls content/concepts/` (and look for synonyms). If it exists,
  reference it instead of creating a near-duplicate.
* Do not create concepts that merely restate a method family (use `method-monte-carlo-simulation`
  rather than a concept called "monte carlo methods"); specific techniques and quantities
  (`importance-sampling`, `metropolis-hastings-algorithm`) are good concepts.
* `relatedConceptIds` may only reference concept files that exist when you finish.

## 4. Record shapes
See `schemas/index.ts` for the authoritative definition. Gold-standard examples:

* Discipline: `content/disciplines/category-19/computational-fluid-dynamics.json`
* Concept: `content/concepts/reynolds-number.json`

File layout:

```
content/scientific-groups/groups.json            array of 7 groups
content/categories/category-NN.json              one category per file
content/disciplines/category-NN/<slug>.json      one discipline per file, in its PRIMARY category folder
content/concepts/<slug>.json                     one concept per file
content/methods/<slug>.json                      one method family per file (techniques embedded)
content/mathematics/<slug>.json                  one mathematical foundation per file
content/engines/engines.json                     array of proposed computational engines
content/industries/<slug>.json                   one industry per file (applications embedded)
content/problems/<theme>.json                    arrays of problems
content/tools/<domain>.json                      arrays of tools
content/datasets/datasets.json                   array of datasets
content/projects/<theme>.json                    arrays of projects
content/learning-paths/<slug>.json               one path per file
content/principles/<slug>.json                   one universal principle per file (Apply-Anywhere)
content/relationships/*.json                     arrays of extra typed relationships
```

## 5. Workflow
1. Write or edit JSON files.
2. `npx tsx scripts/validate/check-files.ts <files>` until there are no errors.
3. `npm run content:validate` for the whole knowledge base, `npm run content:report` for counts.
4. `npm run content:build` regenerates `generated/` (search index, graph, API data).

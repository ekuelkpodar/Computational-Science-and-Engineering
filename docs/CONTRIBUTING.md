# Contributing

Contributions of content, corrections, references and code are welcome.

## Content
1. Read [CONTENT_GUIDELINES](CONTENT_GUIDELINES.md) and look at the gold examples (`content/disciplines/category-19/computational-fluid-dynamics.json`, `content/concepts/reynolds-number.json`).
2. Use IDs from the registries. Add new tools, methods or industries to `content/registry/*.json` first.
3. Write in your own words for the specific subject. Templated text and name swaps are rejected by review and by the duplicate-text tests.
4. Follow [SCIENTIFIC_REFERENCES](SCIENTIFIC_REFERENCES.md): no invented sources, and a DOI only when you know it.
5. Run `npx tsx scripts/validate/check-files.ts <your files>`, then `npm run content:validate`.
6. Leave `verificationStatus` as `pending_review`. Reviewers with relevant expertise set `verified`.

## Corrections
Open an issue with the record ID, what is wrong and a source. Maintainers set `needs_correction` until it is fixed.

## Code
- Use TypeScript strict and keep server components as the default. Add `"use client"` only for interactivity.
- Pages must use the repository interface, never read files directly.
- Add or adjust tests. `npm run lint && npm run typecheck && npm test` must pass, and so must `npm run test:e2e` for UI changes.
- Accessibility is a requirement: keyboard operation, labels, contrast and reduced motion.

## Commit style
Use short imperative subjects. Explain why in the body.

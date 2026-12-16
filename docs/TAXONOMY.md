# Taxonomy

The atlas uses the supplied taxonomy: **7 scientific groups → 40 categories → disciplines**. The source is kept verbatim in `content/taxonomy/source-taxonomy.md`. `npm run taxonomy:import` parses it into `content/taxonomy/taxonomy.json`.

| Group | Colour | Categories |
|---|---|---|
| Fundamental computational sciences | Indigo | 01–04 |
| Physical and space sciences | Blue | 05–10 |
| Life sciences | Emerald | 11–14 |
| Medical and health sciences | Rose | 15–18 |
| Engineering sciences | Amber | 19–31 |
| Social, economic and human sciences | Violet | 32–37 |
| Complex systems and intelligence sciences | Teal | 38–40 |

The exact category membership is defined in `taxonomy.json` and shown on `/atlas`.

## Deduplication rules
1. **Canonical record.** When the same field appears in several categories, it becomes one discipline. Its `primaryCategoryId` is the first occurrence, unless an override applies, and every other occurrence becomes a cross-listing in `categoryIds`.
2. **Aliases.** Near-identical names are merged. For example, *computational solid-state physics* becomes *computational condensed matter physics*, and *personalized medicine* becomes *precision medicine*. Old slugs redirect permanently.
3. **Reclassification.** Some items are methods rather than disciplines: Monte Carlo methods, MCMC, system dynamics, evolutionary computation and swarm intelligence. They become method or algorithm records, are kept in the import mapping, and their old URLs redirect to the new record.
4. **Primary-category overrides.** A field is moved to a better-fitting home when needed. For example, acoustics moves to mechanical engineering, and photonics and electromagnetics move to electrical engineering.

All decisions live in `content/taxonomy/reclassification.json`. The resulting mapping is published at `/atlas#import-mapping` and through `/api/v1`. Nothing from the source list is dropped.

## Counts
The current counts (source items, canonical disciplines, aliases and reclassified items) are shown on `/atlas` and in `docs/CONTENT_PROGRESS.md`. Both are computed, never typed by hand.

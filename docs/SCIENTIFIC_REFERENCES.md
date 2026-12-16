# Scientific References Policy

## Principles
1. **Never fabricate.** No invented citations, URLs, DOIs, statistics, quotes or benchmark numbers. If a source is unknown, leave it out and leave the record as `pending_review`.
2. **Prefer canonical sources:** standard textbooks, seminal peer-reviewed papers, review articles, official documentation and standards bodies.
3. **Include a DOI only when it is known with confidence.** A reference without a DOI is better than one with a wrong DOI.
4. **Shorten uncertain author lists** to the first author ("et al." is shown automatically) rather than guess co-authors.
5. **Never present numbers as current** (market sizes, user counts, performance figures) unless they come with a dated source.

## How references are stored
References are written inline in each record (`references: [{title, authors, year, type, venue, publisher, doi, url, peerReviewed}]`). At build time they are deduplicated by DOI, or by title+year when there is no DOI, into `ref-<hash>` records that track `citedBy`. `/resources` lists them all by type.

## Automated existence check
`npm run references:verify` (`scripts/research/verify-references.ts`) queries the public Crossref REST API with a generic User-Agent; no personal data is sent.
- **With a DOI:** the DOI must resolve, and the registered title must be similar (word-overlap ≥ 0.6). Otherwise the reference is flagged.
- **Without a DOI:** a bibliographic search accepts a match only at title similarity ≥ 0.85 with a compatible year.
- Results go to `content/references/verification.json`. The check can be resumed with `--limit`, and `--recheck` forces a fresh run.

| Result | Meaning |
|---|---|
| `verified` | A work with this title (and DOI) exists in Crossref |
| `unverified` | No confident match. Common and expected for books, courses and documentation, which Crossref covers poorly. **This is not evidence that the citation is wrong** |
| `not_checked` | The check has not run, or the network failed |

**What this check does not show:** that the work supports the specific claim in the atlas text. That needs a human expert, and only an expert review sets a record to `verified`.

## Record statuses
`verified` (expert-reviewed) · `partially_verified` (at least one reference matched in Crossref) · `pending_review` (default) · `needs_correction` (an issue was reported) · `archived`. The current breakdown is on `/quality` and in [CONTENT_QUALITY_REPORT](CONTENT_QUALITY_REPORT.md).

## Software facts
Tool records give the name, license, install command and URLs. The authors checked these against PyPI JSON, conda, repository LICENSE files and HTTP status checks of official sites, and recorded what was checked in `verificationNotes`. Sites that block automated requests are noted. Time-sensitive facts, such as maintenance status and project renames, are dated by `lastReviewed`.

## Reporting a problem
Open an issue or pull request with the record ID, the problem and a source. The record moves to `needs_correction` until it is resolved.

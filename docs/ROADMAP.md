# Roadmap

## Near term
- **Expert review programme.** Recruit domain reviewers per group, add a review log per record (reviewer, date, scope) and promote records to `verified`.
- **Full Crossref pass** over all references on a schedule (CI cron), plus a DataCite check for DOIs that Crossref doesn't hold.
- **Claim-level citations:** link individual statements to specific references.
- Category overviews and discipline records for any taxonomy items still pending (see CONTENT_PROGRESS).
- Merge near-duplicate concepts flagged by authors, for example `partition-coefficient` and `octanol-water-partition-coefficient`.

## Product
- Saved graph layouts and shareable graph states in the URL.
- Search improvements: show facet counts on the palette, and add a "did you mean" suggestion.
- Learning paths: prerequisite-aware recommendations based on completed steps.
- More lab demos: Navier–Stokes lid-driven cavity, SIR on networks, Kuramoto synchronization, Ising model.
- Internationalization of the interface strings.

## Platform
- Incremental regeneration of pages in PostgreSQL mode.
- Full-text search in Postgres (`tsvector`) for server-side search at scale.
- Signed, versioned dataset releases (Zenodo DOI) for citation by the ecosystem.
- Implement the first **computational engine** prototype with USDE (see USDE_INTEGRATION).

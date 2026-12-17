# Deployment

## Any Node host
```bash
npm ci && npm run build && npm start      # PORT=3000 by default
```

## Docker (static mode)
```bash
docker build -t cse-atlas .
docker run -p 3000:3000 -e NEXT_PUBLIC_SITE_URL=https://atlas.example.org cse-atlas
```
The image runs as a non-root user from the Next.js standalone output and has a health check on `/api/v1/statistics`.

## Docker Compose
- `docker compose up` serves static mode on port 3000.
- `docker compose --profile postgres up` starts Postgres 16, migrates and seeds it, and serves MODE 2 on port 3001.

## Vercel or similar platforms
Use the defaults. The build command (`npm run build`) generates the content itself, and `generated/` is included in output tracing through `next.config.ts`. Set `NEXT_PUBLIC_SITE_URL`.

## CI/CD
`.github/workflows/ci.yml` runs validate → build content → lint → typecheck → unit and content tests → report → `next build` → Playwright (desktop, mobile and axe), plus a PostgreSQL job that migrates, seeds and runs the repository contract tests in MODE 2.

## Operational notes
- No secrets are needed in static mode.
- Content updates mean a rebuild and redeploy, because pages are pre-rendered. In PostgreSQL mode, API data refreshes on reseed. Pre-rendered pages still need a rebuild, or a switch to on-demand rendering.
- The search index (`/data/search-docs.json`, a few MB) and the graph (`/data/graph.json`) are static files served with caching headers.

## GitHub Pages (static site)

Live site: https://ekuelkpodar.github.io/Computational-Science-and-Engineering/

`.github/workflows/pages.yml` publishes a fully static build on every push to `main`: it runs
`node scripts/build-pages.mjs` and replaces the `gh-pages` branch with the contents of `out/`.
GitHub Pages serves that branch (Settings → Pages → Source: *Deploy from a branch*, `gh-pages`, `/ (root)`).
The build script:

1. builds the content and the export files (`public/data/exports/`);
2. sets `app/api` aside, because GitHub Pages cannot run server code, and restores it afterwards;
3. runs `next build` with `NEXT_OUTPUT=export`, `NEXT_PUBLIC_STATIC_SITE=1` and the repository
   name as `NEXT_PUBLIC_BASE_PATH`, writing the site to `out/`;
4. removes the duplicate per-segment prefetch files (`__next.*.txt`, about 240 MB), keeping the
   site (about 820 MB) under GitHub Pages' 1 GB limit. The router falls back to each page's
   `index.txt`, so prefetches of those files show as 404s in the browser console; this is expected.

On the static site, search, the problem finder, the knowledge graph, comparisons, the lab, bookmarks
and progress all run in the browser. The `/api/v1` endpoints are not available; the About page and
footer link to the downloadable JSON, CSV, JSON-LD, GraphML, Markdown and Turtle files instead.
Clicking a graph edge points to the endpoint pages for the explanation rather than fetching it.
Deploy the Docker image if you need the live API.

To try the static build locally:

```bash
NEXT_PUBLIC_BASE_PATH=/Computational-Science-and-Engineering node scripts/build-pages.mjs
# then serve a folder containing out/ under the name Computational-Science-and-Engineering
```

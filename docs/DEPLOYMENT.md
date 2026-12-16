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

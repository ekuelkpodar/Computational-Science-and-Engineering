# Setup

## Requirements
- Node.js 22 (or 20.9+) and npm.
- Optional: PostgreSQL 14+ for MODE 2, and Docker.

## Static mode (default)
```bash
npm install
npm run content:build     # compile content → generated/ and public/data/
npm run dev               # http://localhost:3000
```
`npm run build` runs `content:build` and then `next build`, which pre-renders about 3,400 pages.

## Environment
Copy `.env.example` to `.env.local`.

| Variable | Default | Purpose |
|---|---|---|
| `DATA_MODE` | `static` | `static` or `postgres` |
| `DATABASE_URL` | — | Postgres connection string (MODE 2) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Absolute URLs in sitemap, JSON-LD, RDF |

## PostgreSQL mode
```bash
export DATABASE_URL=postgres://atlas:atlas@localhost:5432/atlas
npm run content:build
npm run db:migrate
npm run db:seed
DATA_MODE=postgres npm run dev
```
`docker compose --profile postgres up` does all of this in containers (see DEPLOYMENT).

## Working on content
```bash
npx tsx scripts/validate/check-files.ts content/disciplines/category-19/   # quick per-file check
npm run content:validate                                                  # strict, whole tree
npm run content:report                                                    # refresh reports
npm run references:verify -- --limit 200                                  # Crossref check (network)
```

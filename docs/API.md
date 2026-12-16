# API (v1, read-only)

Base path: `/api/v1`. The machine-readable OpenAPI 3.1 document is at `/api/v1/openapi.json`. CORS is open, and every endpoint uses `GET` only.

## Envelope
```json
{ "apiVersion": "v1", "data": …, "meta": { "total": 603, "page": 1, "pageSize": 50, "pageCount": 13 } }
```
Errors return `{ "apiVersion": "v1", "error": { "status": 404, "message": "…" } }`.

## Collections
`groups, categories, disciplines, concepts, mathematics, methods, algorithms, industries, applications, problems, tools, datasets, projects, learning-paths, principles, engines, references`

| Endpoint | Description |
|---|---|
| `GET /api/v1/{collection}` | List. `page`, `pageSize` (≤500), `sort=field` or `-field`, `q` (substring), `fields=id,name` (sparse), and **any field as a filter**. Scalar fields must match exactly; array fields match by membership, including arrays of `{id}` links |
| `GET /api/v1/{collection}/{slug}` | One record by slug, id or alias. `expand=relationships,references` |
| `GET /api/v1/relationships` | `source`, `target`, `entity` (either end), `type`, plus pagination |
| `GET /api/v1/graph` | Compact graph, or `focus=<id>&depth=1|2` |
| `GET /api/v1/search?q=&type=&limit=` | The same fuzzy, synonym-aware engine as the UI |
| `GET /api/v1/match?q=` | Deterministic problem matcher with explanations and aggregated discipline and method recommendations |
| `GET /api/v1/statistics` | Live counts and verification breakdown |
| `GET /api/v1/export?format=json|csv|jsonld|graphml|markdown|turtle&collection=` | Downloads |

## Examples
```bash
curl '/api/v1/disciplines?methodIds=method-agent-based-modeling&fields=id,name&sort=name'
curl '/api/v1/disciplines/computational-fluid-dynamics?expand=relationships'
curl '/api/v1/industries?pageSize=100&fields=id,name,applicationIds'
curl '/api/v1/relationships?entity=discipline-computational-epidemiology&type=APPLIED_IN'
curl '/api/v1/match?q=How%20do%20I%20optimize%20truck%20deliveries%3F'
curl -o atlas.ttl '/api/v1/export?format=turtle'
```

## Versioning and stability
- Breaking changes will get a new prefix (`/api/v2`). Fields may be added within v1.
- Responses are cacheable: `s-maxage=3600`.
- Content licence: CC BY 4.0. Show each record's `verificationStatus` to your users.

# Ecosystem Integration (USDE, UNDE, Complexity Atlas)

The CSE Atlas is the **knowledge layer** of the ecosystem. It runs fully on its own and none of the other projects is required. They integrate with it only by reading its data.

## Integration surfaces
1. **REST API** (`/api/v1`, [API](API.md)): stable, versioned, read-only and CORS-enabled.
2. **Bulk datasets:** `npm run content:export` writes JSON, CSV, JSON-LD, GraphML, Markdown and Turtle to `exports/` and `public/data/exports/`. The same formats are available live at `/api/v1/export`.
3. **Linked data:** JSON-LD (`schema.org` plus the `cse:` vocabulary) and RDF/Turtle, with stable entity IRIs `${SITE_URL}/id/<entity-id>` and typed predicates `cse:<RELATIONSHIP_TYPE>`.
4. **Graph:** GraphML for network-analysis pipelines, which is where Complexity Atlas overlaps most.

## Computational engines (status: proposed)
`/engines` and `GET /api/v1/engines` describe reusable engines (numerical, stochastic simulation, agent-based, network, optimization, inference, symbolic regression and more). Each one lists its **inputs, outputs, methods, model families, validation requirements and computational requirements**.

These are **specifications, not implementations**, and every record carries `status: "proposed"`. A suggested contract for USDE:

```
POST /engines/{engine-id}/runs
  { "model": <model family>, "inputs": {...}, "config": {...} }
→ { "runId", "status", "outputs": {...}, "diagnostics": {...}, "provenance": { "atlasVersion", "engineVersion" } }
```
- Engines should report the atlas `methodIds` and `disciplineIds` they implement, so the atlas can link back to them.
- Validation should follow each engine's `validationRequirements`: benchmark problems, conservation checks and calibration diagnostics.
- When an engine is implemented, its status changes from `proposed` to `prototype` and then `implemented`, and `/engines` links to the live service.

## Mapping suggestions
- **UNDE:** use `industries`, `applications` and `problems` to route a user's goal to methods. The `/api/v1/match` endpoint is a deterministic starting point.
- **Complexity Atlas:** reuse `principles` (`/connections`), the category 38–40 disciplines and the `SHARES_PRINCIPLE_WITH` edges.

## Governance
- Atlas IDs are stable. Renamed records keep their old slugs as aliases.
- Consumers should display `verificationStatus` and link back to the atlas page for attribution (CC BY 4.0).

import { getRepository } from "@/lib/repository";
import { API_COLLECTIONS, ok } from "@/lib/api/http";
import { EXPORT_FORMATS } from "@/lib/export/formats";

/** API index: discoverable list of endpoints. Full schema at /api/v1/openapi.json. */
export async function GET() {
  const s = await getRepository().statistics();
  return ok({
    name: "CSE Atlas API", version: "v1", readOnly: true, openapi: "/api/v1/openapi.json", docs: "/about#open-data-and-integration",
    collections: Object.fromEntries(Object.keys(API_COLLECTIONS).map((c) => [c, { list: `/api/v1/${c}`, detail: `/api/v1/${c}/{slug}` }])),
    endpoints: { relationships: "/api/v1/relationships?source=&target=&entity=&type=", graph: "/api/v1/graph?focus=&depth=", search: "/api/v1/search?q=", match: "/api/v1/match?q=", statistics: "/api/v1/statistics", export: `/api/v1/export?format=${EXPORT_FORMATS.join("|")}&collection=` },
    conventions: { envelope: "{ apiVersion, data, meta }", pagination: "page, pageSize (≤500)", sorting: "sort=field or sort=-field", filtering: "any field=value; arrays match by membership", sparseFields: "fields=id,name" },
    counts: s.counts,
  });
}

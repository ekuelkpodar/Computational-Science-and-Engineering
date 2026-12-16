import { API_COLLECTIONS } from "./http";
import { EXPORT_FORMATS } from "../export/formats";
import { SITE_URL } from "../site";

const page = [
  { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
  { name: "pageSize", in: "query", schema: { type: "integer", minimum: 1, maximum: 500, default: 50 } },
  { name: "sort", in: "query", description: "Field name; prefix with - for descending (e.g. -name).", schema: { type: "string" } },
  { name: "q", in: "query", description: "Case-insensitive substring filter on name/title/summary/description.", schema: { type: "string" } },
  { name: "fields", in: "query", description: "Comma-separated sparse fieldset, e.g. id,name,slug.", schema: { type: "string" } },
];
const envelope = (data: object) => ({ type: "object", properties: { apiVersion: { type: "string", const: "v1" }, data, meta: { type: "object" } } });
const json = (schema: object, description = "OK") => ({ description, content: { "application/json": { schema } } });

/** OpenAPI 3.1 description of the read-only v1 API. */
export function openApiDocument() {
  const paths: Record<string, unknown> = {};
  for (const c of Object.keys(API_COLLECTIONS)) {
    paths[`/api/v1/${c}`] = { get: { tags: ["collections"], summary: `List ${c}`, description: "Any other query parameter filters by field: scalars must match exactly; array fields match by membership (e.g. methodIds=method-network-modeling).", parameters: page, responses: { 200: json(envelope({ type: "array", items: { type: "object" } })) } } };
    paths[`/api/v1/${c}/{slug}`] = { get: { tags: ["collections"], summary: `Get one ${c} record by slug or id`, parameters: [{ name: "slug", in: "path", required: true, schema: { type: "string" } }, { name: "expand", in: "query", description: "relationships,references", schema: { type: "string" } }], responses: { 200: json(envelope({ type: "object" })), 404: { description: "Not found" } } } };
  }
  paths["/api/v1/relationships"] = { get: { tags: ["graph"], summary: "Typed, explained relationships", parameters: [...["source", "target", "entity", "type"].map((name) => ({ name, in: "query", schema: { type: "string" } })), ...page], responses: { 200: json(envelope({ type: "array", items: { $ref: "#/components/schemas/Relationship" } })) } } };
  paths["/api/v1/graph"] = { get: { tags: ["graph"], summary: "Compact whole graph, or a neighbourhood with ?focus=<id>&depth=1|2", parameters: [{ name: "focus", in: "query", schema: { type: "string" } }, { name: "depth", in: "query", schema: { type: "integer", enum: [1, 2] } }], responses: { 200: json(envelope({ type: "object" })) } } };
  paths["/api/v1/search"] = { get: { tags: ["search"], summary: "Fuzzy, synonym-aware search", parameters: [{ name: "q", in: "query", required: true, schema: { type: "string" } }, { name: "type", in: "query", schema: { type: "string" } }, { name: "limit", in: "query", schema: { type: "integer", maximum: 100 } }], responses: { 200: json(envelope({ type: "array" })) } } };
  paths["/api/v1/match"] = { get: { tags: ["search"], summary: "Deterministic problem matcher with explanations", parameters: [{ name: "q", in: "query", required: true, schema: { type: "string" } }], responses: { 200: json(envelope({ type: "object" })) } } };
  paths["/api/v1/statistics"] = { get: { tags: ["meta"], summary: "Live counts and verification breakdown", responses: { 200: json(envelope({ type: "object" })) } } };
  paths["/api/v1/export"] = { get: { tags: ["export"], summary: "Download content", parameters: [{ name: "format", in: "query", schema: { type: "string", enum: EXPORT_FORMATS } }, { name: "collection", in: "query", schema: { type: "string", enum: Object.keys(API_COLLECTIONS) } }], responses: { 200: { description: "File in the requested format" } } } };
  return {
    openapi: "3.1.0",
    info: { title: "Computational Science & Engineering Atlas API", version: "1.0.0", description: "Read-only access to the atlas knowledge base for ecosystem projects (Complexity Atlas, USDE, UNDE) and anyone else. Content is pending expert review unless verificationStatus says otherwise.", license: { name: "Content: CC BY 4.0 · Code: MIT" } },
    servers: [{ url: SITE_URL }],
    paths,
    components: { schemas: { Relationship: { type: "object", required: ["id", "sourceId", "targetId", "relationshipType", "explanation"], properties: { id: { type: "string" }, sourceId: { type: "string" }, targetId: { type: "string" }, relationshipType: { type: "string" }, explanation: { type: "string" }, verificationStatus: { type: "string" }, derived: { type: "boolean" } } } } },
  };
}

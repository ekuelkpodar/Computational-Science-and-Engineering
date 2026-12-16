import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { snapshot } from "@/lib/repository/snapshot";
import { CONTENT_TYPES, EXPORT_FORMATS, EXTENSIONS, serialize, type ExportFormat } from "@/lib/export/formats";
import { API_COLLECTIONS, CORS, fail } from "@/lib/api/http";

/** `?format=json|csv|jsonld|graphml|markdown|turtle&collection=disciplines` */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const format = (sp.get("format") ?? "json") as ExportFormat;
  if (!EXPORT_FORMATS.includes(format)) return fail(400, `Unsupported format "${format}".`, { formats: EXPORT_FORMATS });
  const col = sp.get("collection");
  if (col && !API_COLLECTIONS[col]) return fail(404, `Unknown collection "${col}".`);
  const kb = await snapshot(getRepository());
  const body = serialize(kb, format, col ? API_COLLECTIONS[col] : undefined);
  return new Response(body, { headers: { ...CORS, "Content-Type": CONTENT_TYPES[format], "Content-Disposition": `inline; filename="cse-atlas-${col ?? "all"}.${EXTENSIONS[format]}"` } });
}

import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { API_COLLECTIONS, fail, ok } from "@/lib/api/http";

/** Detail by slug (or full id). `?expand=relationships,references` embeds related data. */
export async function GET(req: NextRequest, { params }: { params: Promise<{ collection: string; slug: string }> }) {
  const { collection, slug } = await params;
  const c = API_COLLECTIONS[collection];
  if (!c) return fail(404, `Unknown collection "${collection}".`);
  const repo = getRepository();
  let rec = (await repo.bySlug(c, slug)) as Record<string, unknown> | null;
  if (!rec) rec = (await repo.byId(slug)) as Record<string, unknown> | null;
  if (!rec) {
    const alias = await repo.resolveAlias(collection.replace(/s$/, ""), slug);
    if (alias) rec = (await repo.byId(alias)) as Record<string, unknown> | null;
  }
  if (!rec) return fail(404, `No ${collection} record "${slug}".`);
  const expand = new Set((req.nextUrl.searchParams.get("expand") ?? "").split(",").filter(Boolean));
  const extra: Record<string, unknown> = {};
  if (expand.has("relationships")) extra.relationships = await repo.relationships({ anyId: rec.id as string });
  if (expand.has("references") && Array.isArray(rec.referenceIds)) {
    const ids = new Set(rec.referenceIds as string[]);
    extra.references = (await repo.all("references")).filter((r) => ids.has(r.id));
  }
  return ok({ ...rec, ...extra });
}

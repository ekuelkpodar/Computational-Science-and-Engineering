import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { API_COLLECTIONS, fail, listQuery, ok } from "@/lib/api/http";

export async function GET(req: NextRequest, { params }: { params: Promise<{ collection: string }> }) {
  const { collection } = await params;
  const c = API_COLLECTIONS[collection];
  if (!c) return fail(404, `Unknown collection "${collection}".`, { collections: Object.keys(API_COLLECTIONS) });
  const items = (await getRepository().all(c)) as unknown as Record<string, unknown>[];
  const { items: data, meta } = listQuery(items, req.nextUrl.searchParams);
  return ok(data, { ...meta, collection });
}

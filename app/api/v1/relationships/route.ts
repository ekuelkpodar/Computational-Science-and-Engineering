import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { listQuery, ok } from "@/lib/api/http";

/** `?source=&target=&entity=&type=` plus standard pagination. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const rels = await getRepository().relationships({ sourceId: sp.get("source") ?? undefined, targetId: sp.get("target") ?? undefined, anyId: sp.get("entity") ?? undefined, type: sp.get("type") ?? undefined });
  const rest = new URLSearchParams([...sp].filter(([k]) => !["source", "target", "entity", "type"].includes(k)));
  const { items, meta } = listQuery(rels as unknown as Record<string, unknown>[], rest);
  return ok(items, meta);
}

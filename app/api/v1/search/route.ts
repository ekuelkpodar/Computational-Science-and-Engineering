import type { NextRequest } from "next/server";
import type MiniSearch from "minisearch";
import { getRepository } from "@/lib/repository";
import { snapshot } from "@/lib/repository/snapshot";
import { buildSearchDocs, type SearchDoc } from "@/lib/search/documents";
import { createIndex, runSearch } from "@/lib/search/engine";
import { fail, ok } from "@/lib/api/http";

let index: Promise<MiniSearch<SearchDoc>> | null = null;
/** `?q=&type=&limit=` — the same fuzzy, synonym-aware engine the UI uses. */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const q = sp.get("q")?.trim();
  if (!q) return fail(400, "Query parameter q is required.");
  index ??= snapshot(getRepository()).then((kb) => createIndex(buildSearchDocs(kb)));
  const hits = runSearch(await index, q, { types: sp.get("type")?.split(",").filter(Boolean), limit: Math.min(Number(sp.get("limit")) || 20, 100) });
  return ok(hits.map(({ id, t, n, s, u, score }) => ({ id, type: t, name: n, summary: s, href: u, score: Math.round(score * 100) / 100 })), { total: hits.length, query: q });
}

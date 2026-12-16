import type { NextRequest } from "next/server";
import { getRepository } from "@/lib/repository";
import { snapshot } from "@/lib/repository/snapshot";
import { buildCompactGraph } from "@/lib/graph/compact";
import { ok, fail } from "@/lib/api/http";

/** Whole compact graph, or `?focus=<id>&depth=1|2` neighbourhood as nodes/edges with explanations. */
export async function GET(req: NextRequest) {
  const repo = getRepository();
  const focus = req.nextUrl.searchParams.get("focus");
  if (!focus) return ok(buildCompactGraph(await snapshot(repo)));
  const depth = Math.min(Number(req.nextUrl.searchParams.get("depth")) || 1, 2);
  if (!(await repo.byId(focus))) return fail(404, `Unknown entity "${focus}".`);
  const seen = new Set([focus]);
  let frontier = [focus];
  const edges = new Map<string, Awaited<ReturnType<typeof repo.relationships>>[number]>();
  for (let d = 0; d < depth; d++) {
    const next: string[] = [];
    for (const id of frontier) for (const r of await repo.relationships({ anyId: id })) {
      edges.set(r.id, r);
      for (const n of [r.sourceId, r.targetId]) if (!seen.has(n)) { seen.add(n); next.push(n); }
    }
    frontier = next.slice(0, 400);
  }
  const nodes = await repo.refs([...seen]);
  const ids = new Set(nodes.map((n) => n.id));
  return ok({ nodes, edges: [...edges.values()].filter((e) => ids.has(e.sourceId) && ids.has(e.targetId)) });
}

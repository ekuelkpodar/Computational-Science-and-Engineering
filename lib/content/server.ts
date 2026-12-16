import { notFound, permanentRedirect } from "next/navigation";
import { getRepository } from "@/lib/repository";
import type { Collection } from "@/lib/repository/types";
import type { KnowledgeBase, ReferenceRecord } from "./types";
import { hrefFor } from "./links";

/** Fetch an entity by slug; follow alias redirects (e.g. synonymous discipline names) or 404. */
export async function getOr404<C extends Collection>(collection: C, slug: string, aliasType?: string): Promise<KnowledgeBase[C][number]> {
  const repo = getRepository();
  const rec = await repo.bySlug(collection, slug);
  if (rec) return rec;
  if (aliasType) {
    const target = await repo.resolveAlias(aliasType, slug);
    if (target) permanentRedirect(hrefFor(target));
  }
  notFound();
}
export async function referencesFor(ids: string[]): Promise<ReferenceRecord[]> {
  const all = await getRepository().all("references");
  const set = new Set(ids);
  return all.filter((r) => set.has(r.id));
}
export function jsonLd(data: object) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

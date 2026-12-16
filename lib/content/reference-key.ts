import type { ReferenceInput } from "../../schemas";
import { slugify } from "../taxonomy/slug";
/** Stable deduplication key for a reference: DOI when present, otherwise slugified title + year. */
export function referenceKey(r: Pick<ReferenceInput, "doi" | "title" | "year">): string {
  if (r.doi) return `doi:${r.doi.toLowerCase()}`;
  return `t:${slugify(r.title).slice(0, 80)}:${r.year ?? ""}`;
}

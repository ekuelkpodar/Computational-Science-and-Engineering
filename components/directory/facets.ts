/** Shared (server + client) directory types and helpers. */
export type DirItem = { id: string; href: string; name: string; summary: string; meta?: string; badges?: string[]; facets: Record<string, string | string[] | undefined>; sortKeys?: Record<string, string | number> };
export type Facet = { key: string; label: string; options: { value: string; label: string; count?: number }[] };

/** Count distinct facet values across items (call on the server; pass the result to <Directory>). */
export function facetOptions<T>(items: T[], get: (t: T) => string | string[] | undefined, label: (v: string) => string): Facet["options"] {
  const counts = new Map<string, number>();
  for (const it of items) { const v = get(it); for (const x of Array.isArray(v) ? v : v ? [v] : []) counts.set(x, (counts.get(x) ?? 0) + 1); }
  return [...counts.entries()].map(([value, count]) => ({ value, label: label(value), count })).sort((a, b) => a.label.localeCompare(b.label));
}

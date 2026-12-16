import { NextResponse } from "next/server";
import type { Collection } from "../repository/types";

export const API_VERSION = "v1";
export const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, OPTIONS", "Cache-Control": "public, max-age=300, s-maxage=3600" };

/** Public path segment → repository collection. */
export const API_COLLECTIONS: Record<string, Collection> = {
  groups: "groups", categories: "categories", disciplines: "disciplines", concepts: "concepts", mathematics: "math", methods: "methods",
  algorithms: "algorithms", industries: "industries", applications: "applications", problems: "problems", tools: "tools", datasets: "datasets",
  projects: "projects", "learning-paths": "paths", principles: "principles", engines: "engines", references: "references",
};

export function ok(data: unknown, meta?: Record<string, unknown>, init?: ResponseInit) {
  return NextResponse.json({ apiVersion: API_VERSION, data, ...(meta ? { meta } : {}) }, { ...init, headers: { ...CORS, ...(init?.headers ?? {}) } });
}
export function fail(status: number, message: string, details?: unknown) {
  return NextResponse.json({ apiVersion: API_VERSION, error: { status, message, ...(details ? { details } : {}) } }, { status, headers: CORS });
}

const RESERVED = new Set(["page", "pageSize", "sort", "q", "fields"]);
/**
 * Generic list query: `?page=&pageSize=&sort=name|-name&q=text&fields=id,name&<field>=<value>`.
 * Field filters match scalars exactly and arrays by membership (`methodIds=method-monte-carlo-simulation`).
 */
export function listQuery<T extends Record<string, unknown>>(items: T[], params: URLSearchParams) {
  let out = items;
  for (const [k, v] of params) {
    if (RESERVED.has(k) || !v) continue;
    out = out.filter((r) => {
      const f = r[k];
      if (Array.isArray(f)) return f.some((x) => (typeof x === "object" && x && "id" in x ? (x as { id: unknown }).id === v : String(x) === v));
      return f !== undefined && String(f) === v;
    });
  }
  const q = params.get("q")?.toLowerCase().trim();
  if (q) out = out.filter((r) => [r.name, r.title, r.summary, r.definition, r.description].some((s) => typeof s === "string" && s.toLowerCase().includes(q)));
  const sort = params.get("sort");
  if (sort) {
    const desc = sort.startsWith("-");
    const key = desc ? sort.slice(1) : sort;
    out = [...out].sort((a, b) => {
      const x = a[key], y = b[key];
      const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
      return desc ? -c : c;
    });
  }
  const pageSize = Math.min(Math.max(Number(params.get("pageSize")) || 50, 1), 500);
  const page = Math.max(Number(params.get("page")) || 1, 1);
  const total = out.length;
  let pageItems: Record<string, unknown>[] = out.slice((page - 1) * pageSize, page * pageSize);
  const fields = params.get("fields")?.split(",").map((s) => s.trim()).filter(Boolean);
  if (fields?.length) pageItems = pageItems.map((r) => Object.fromEntries(fields.filter((f) => f in r).map((f) => [f, r[f]])));
  return { items: pageItems, meta: { total, page, pageSize, pageCount: Math.ceil(total / pageSize) } };
}

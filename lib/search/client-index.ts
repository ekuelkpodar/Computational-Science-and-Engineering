"use client";
import { useEffect, useState } from "react";
import type MiniSearch from "minisearch";
import type { SearchDoc } from "./documents";
import { createIndex } from "./engine";
import { withBase } from "@/lib/base-path";

let promise: Promise<{ ms: MiniSearch<SearchDoc>; docs: SearchDoc[] }> | null = null;
/** Lazily fetch the compact documents and build the in-browser index once per session. */
export function loadSearchIndex() {
  promise ??= fetch(withBase("/data/search-docs.json"))
    .then((r) => { if (!r.ok) throw new Error(`search index unavailable (${r.status})`); return r.json(); })
    .then((docs: SearchDoc[]) => ({ ms: createIndex(docs), docs }));
  promise.catch(() => { promise = null; });
  return promise;
}
export function useSearchIndex(enabled = true) {
  const [state, setState] = useState<{ ms: MiniSearch<SearchDoc>; docs: SearchDoc[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    loadSearchIndex().then((s) => alive && setState(s)).catch((e) => alive && setError(String(e.message ?? e)));
    return () => { alive = false; };
  }, [enabled]);
  return { index: state, error };
}

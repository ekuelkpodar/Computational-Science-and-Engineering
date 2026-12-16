"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { X, Plus, Save, Check } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { useUserStore } from "@/lib/store/user-store";

export function ComparePicker({ options }: { options: { slug: string; name: string }[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState("");
  const [saved, setSaved] = useState(false);
  const save = useUserStore((s) => s.saveComparison);
  const nameOf = useMemo(() => new Map(options.map((o) => [o.slug, o.name])), [options]);
  const selected = (sp.get("d") ?? "").split(",").filter((s) => nameOf.has(s)).slice(0, 4);
  const go = (slugs: string[]) => router.push(slugs.length ? `/compare?d=${slugs.join(",")}` : "/compare");
  const matches = q.length > 1 ? options.filter((o) => o.name.toLowerCase().includes(q.toLowerCase()) && !selected.includes(o.slug)).slice(0, 8) : [];
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((s) => (
          <span key={s} className="inline-flex items-center gap-1 rounded-lg bg-accent-soft px-2 py-1 text-sm text-accent">{nameOf.get(s) ?? s}
            <button type="button" aria-label={`Remove ${nameOf.get(s) ?? s}`} onClick={() => go(selected.filter((x) => x !== s))}><X className="h-3.5 w-3.5" /></button></span>
        ))}
        {selected.length < 4 && (
          <div className="relative">
            <label className="sr-only" htmlFor="cmp-add">Add a discipline to compare</label>
            <input id="cmp-add" value={q} onChange={(e) => setQ(e.target.value)} placeholder={selected.length ? "Add another discipline…" : "Choose a discipline…"} className="h-9 w-64 rounded-lg border border-border bg-bg px-3 text-sm" data-testid="compare-input" />
            {matches.length > 0 && (
              <ul className="absolute z-20 mt-1 w-80 rounded-lg border border-border bg-surface p-1 shadow-lg">
                {matches.map((m) => <li key={m.slug}><button type="button" className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-sm hover:bg-surface-2" onClick={() => { setQ(""); go([...selected, m.slug]); }}><Plus className="h-3.5 w-3.5" />{m.name}</button></li>)}
              </ul>
            )}
          </div>
        )}
        {selected.length >= 2 && <Button size="sm" className="ml-auto" onClick={() => { save(selected, selected.map((s) => nameOf.get(s) ?? s)); setSaved(true); }}>{saved ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}{saved ? "Saved to bookmarks" : "Save comparison"}</Button>}
      </div>
      <p className="mt-2 text-xs text-fg-subtle">Compare two to four disciplines.</p>
    </div>
  );
}

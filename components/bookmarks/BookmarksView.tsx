"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Download, Trash2, Upload } from "lucide-react";
import { useHydrated, useUserStore } from "@/lib/store/user-store";
import { TYPE_LABELS } from "@/lib/content/links";
import { Badge, Button, Card, EmptyState, SectionHeading } from "@/components/ui/primitives";

export function BookmarksView() {
  const hydrated = useHydrated();
  const { bookmarks, comparisons, progress, toggleBookmark, removeComparison, resetPath, importState } = useUserStore();
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  if (!hydrated) return <p className="text-fg-subtle">Loading saved items…</p>;

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ format: "cse-atlas-user-data", version: 1, exportedAt: new Date().toISOString(), bookmarks, comparisons, progress }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "cse-atlas-bookmarks.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const onImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (data.format !== "cse-atlas-user-data") throw new Error("This file is not a CSE Atlas export.");
      importState({ bookmarks: Array.isArray(data.bookmarks) ? data.bookmarks : undefined, comparisons: Array.isArray(data.comparisons) ? data.comparisons : undefined, progress: typeof data.progress === "object" ? data.progress : undefined });
      setMsg("Import complete.");
    } catch (e) { setMsg(`Import failed: ${(e as Error).message}`); }
  };
  const groups = new Map<string, typeof bookmarks>();
  for (const b of bookmarks) groups.set(b.type, [...(groups.get(b.type) ?? []), b]);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportJson}><Download className="h-4 w-4" aria-hidden /> Export JSON</Button>
        <Button onClick={() => file.current?.click()}><Upload className="h-4 w-4" aria-hidden /> Import JSON</Button>
        <input ref={file} type="file" accept="application/json" className="sr-only" aria-label="Import bookmarks file" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        {msg && <p role="status" className="self-center text-sm text-fg-muted">{msg}</p>}
      </div>
      <section aria-labelledby="bm">
        <SectionHeading id="bm" title={`Bookmarks (${bookmarks.length})`} />
        {!bookmarks.length ? <EmptyState title="No bookmarks yet">Use the bookmark button on any discipline, method, industry, tool or project page.</EmptyState> : (
          <div className="space-y-6" data-testid="bookmark-list">
            {[...groups].map(([type, list]) => (
              <div key={type}><h3 className="mb-2 text-sm font-semibold text-fg-subtle">{TYPE_LABELS[type] ?? type}</h3>
                <ul className="grid gap-2 md:grid-cols-2">{list.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
                    <Link href={b.href} className="text-sm font-medium text-fg hover:text-accent">{b.name}</Link>
                    <Button size="sm" variant="ghost" aria-label={`Remove bookmark ${b.name}`} onClick={() => toggleBookmark(b)}><Trash2 className="h-3.5 w-3.5" aria-hidden /></Button>
                  </li>))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
      <section aria-labelledby="cmp">
        <SectionHeading id="cmp" title={`Saved comparisons (${comparisons.length})`} />
        {!comparisons.length ? <EmptyState title="No saved comparisons">Open the comparison tool and choose “Save comparison”.</EmptyState> : (
          <ul className="space-y-2">{comparisons.map((c, i) => (
            <li key={i} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 py-2">
              <Link className="text-sm text-fg hover:text-accent" href={`/compare?d=${c.ids.map((id) => id.replace("discipline-", "")).join(",")}`}>{c.names.join(" vs ")}</Link>
              <Button size="sm" variant="ghost" aria-label="Remove comparison" onClick={() => removeComparison(i)}><Trash2 className="h-3.5 w-3.5" aria-hidden /></Button>
            </li>))}</ul>
        )}
      </section>
      <section aria-labelledby="prog">
        <SectionHeading id="prog" title="Learning progress" />
        {!Object.keys(progress).length ? <EmptyState title="No learning paths started">Choose a <Link href="/learning" className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">learning path</Link> and tick off steps as you complete them.</EmptyState> : (
          <div className="grid gap-3 md:grid-cols-2">{Object.entries(progress).map(([pathId, p]) => (
            <Card key={pathId} className="p-4">
              <Link href={`/learning/${pathId.replace(/^path-/, "")}`} className="font-medium text-fg hover:text-accent">{pathId.replace(/^path-/, "").replace(/-/g, " ")}</Link>
              <p className="mt-1 text-sm text-fg-muted"><Badge tone="accent">{p.completed.length} steps done</Badge> · updated {new Date(p.updatedAt).toLocaleDateString()}</p>
              <Button size="sm" variant="ghost" className="mt-2" onClick={() => resetPath(pathId)}>Reset progress</Button>
            </Card>))}</div>
        )}
      </section>
    </div>
  );
}

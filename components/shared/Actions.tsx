"use client";
import { Bookmark, BookmarkCheck, Share2, Check, GitCompare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useUserStore, useHydrated } from "@/lib/store/user-store";
import { Button } from "@/components/ui/primitives";

export function BookmarkButton({ id, name, href, type }: { id: string; name: string; href: string; type: string }) {
  const hydrated = useHydrated();
  const on = useUserStore((s) => s.bookmarks.some((b) => b.id === id));
  const toggle = useUserStore((s) => s.toggleBookmark);
  const active = hydrated && on;
  return (
    <Button size="sm" onClick={() => toggle({ id, name, href, type })} aria-pressed={active} data-testid="bookmark-button">
      {active ? <BookmarkCheck className="h-3.5 w-3.5 text-accent" /> : <Bookmark className="h-3.5 w-3.5" />}{active ? "Saved" : "Save"}
    </Button>
  );
}
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* fall through */ } }
    await navigator.clipboard?.writeText(url);
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  return <Button size="sm" onClick={share}>{copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}{copied ? "Link copied" : "Share"}</Button>;
}
export function CompareLink({ slug }: { slug: string }) {
  return <Link href={`/compare?d=${slug}`} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium hover:bg-surface-2"><GitCompare className="h-3.5 w-3.5" />Compare</Link>;
}

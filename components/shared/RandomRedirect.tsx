"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export function RandomRedirect({ slugs }: { slugs: string[] }) {
  const router = useRouter();
  useEffect(() => {
    const s = slugs[Math.floor(Math.random() * slugs.length)];
    router.replace(s ? `/disciplines/${s}` : "/disciplines");
  }, [router, slugs]);
  return (
    <p className="text-fg-muted" role="status">
      Choosing a random discipline… <Link href="/disciplines" className="text-accent underline">Browse all disciplines</Link>
    </p>
  );
}

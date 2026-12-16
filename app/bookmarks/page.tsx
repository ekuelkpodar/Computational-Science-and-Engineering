import type { Metadata } from "next";
import { PageHeader, Container } from "@/components/ui/primitives";
import { BookmarksView } from "@/components/bookmarks/BookmarksView";

export const metadata: Metadata = { title: "Bookmarks & Progress", description: "Your saved items, comparisons and learning progress, stored locally in this browser." };
export default function BookmarksPage() {
  return (
    <>
      <PageHeader eyebrow="Your atlas" title="Bookmarks and progress" description="Everything on this page is stored only in this browser's local storage. There are no accounts and nothing is sent to a server. Export your data as JSON to back it up or move it to another device." />
      <Container className="py-8"><BookmarksView /></Container>
    </>
  );
}

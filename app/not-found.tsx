import Link from "next/link";
import { Container } from "@/components/ui/primitives";
import { SearchTrigger } from "@/components/search/CommandPalette";

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-accent">404</p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-fg">This page isn’t in the atlas yet</h1>
      <p className="mx-auto mt-3 max-w-xl text-fg-muted">The record may not have been written yet, or the address may have changed. Try searching instead.</p>
      <div className="mx-auto mt-6 max-w-md"><SearchTrigger variant="hero" /></div>
      <p className="mt-6"><Link href="/" className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">Back to the home page</Link></p>
    </Container>
  );
}

import type { Metadata } from "next";
import { getRepository } from "@/lib/repository";
import { Container } from "@/components/ui/primitives";
import { RandomRedirect } from "@/components/shared/RandomRedirect";

export const metadata: Metadata = { title: "Random discipline", robots: { index: false } };

/** Picks a random discipline in the browser, so it also works on static hosts such as GitHub Pages. */
export default async function RandomPage() {
  const slugs = (await getRepository().all("disciplines")).map((d) => d.slug);
  return (
    <Container className="py-16">
      <RandomRedirect slugs={slugs} />
    </Container>
  );
}

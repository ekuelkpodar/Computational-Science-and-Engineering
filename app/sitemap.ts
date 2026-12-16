import type { MetadataRoute } from "next";
import { getRepository } from "@/lib/repository";
import { SITE_URL } from "@/lib/site";

const STATIC = ["", "/atlas", "/categories", "/disciplines", "/concepts", "/methods", "/mathematics", "/industries", "/problems", "/connections", "/graph", "/compare", "/tools", "/learning", "/projects", "/lab", "/resources", "/engines", "/quality", "/about", "/search"];
export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const repo = getRepository();
  const routes: [string, string][] = [["categories", "categories"], ["disciplines", "disciplines"], ["concepts", "concepts"], ["methods", "methods"], ["math", "mathematics"], ["industries", "industries"], ["problems", "problems"], ["tools", "tools"], ["projects", "projects"], ["paths", "learning"], ["principles", "connections"]];
  const lists = await Promise.all(routes.map(([c]) => repo.all(c as "disciplines")));
  const urls: MetadataRoute.Sitemap = STATIC.map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly", priority: p ? 0.7 : 1 }));
  lists.forEach((list, i) => { for (const r of list as { slug: string }[]) urls.push({ url: `${SITE_URL}/${routes[i][1]}/${r.slug}`, changeFrequency: "monthly", priority: 0.5 }); });
  return urls;
}

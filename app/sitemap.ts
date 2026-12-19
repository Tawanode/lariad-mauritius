import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";
import { getPublishedSitemapEntries } from "@/lib/repositories";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl().origin;
  const entries = await getPublishedSitemapEntries();

  return entries.map((entry) => ({
    url: `${siteUrl}${entry.path}`,
    ...(entry.lastModified ? { lastModified: new Date(entry.lastModified) } : {}),
    changeFrequency: entry.changeFrequency,
    priority: entry.priority,
  }));
}

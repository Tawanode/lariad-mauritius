import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";
import { getPublishedSitemapEntries } from "@/lib/repositories";
import { buildAlternatePaths } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl().origin;
  const entries = await getPublishedSitemapEntries();

  const items: MetadataRoute.Sitemap = [];
  for (const entry of entries) {
    const alts = buildAlternatePaths(entry.path);
    const languages = {
      en: `${siteUrl}${alts.en}`,
      fr: `${siteUrl}${alts.fr}`,
      "x-default": `${siteUrl}${alts.en}`,
    };
    const lastModified = entry.lastModified
      ? new Date(entry.lastModified)
      : undefined;

    items.push({
      url: `${siteUrl}${alts.en}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      alternates: { languages },
    });

    items.push({
      url: `${siteUrl}${alts.fr}`,
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: entry.changeFrequency,
      priority: Math.max(0.1, Number((entry.priority - 0.1).toFixed(1))),
      alternates: { languages },
    });
  }

  return items;
}

import "server-only";

import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { resolvePublicMediaUrl } from "@/lib/media/resolve";
import type {
  PublicBrandSettings,
  PublicExperienceItem,
  PublicExperiencesData,
  PublicFaqItem,
  PublicGalleryData,
  PublicGalleryItem,
  PublicMediaItem,
  PublicNavigation,
  SitemapRouteEntry,
} from "@/types/domain";
import {
  PUBLIC_EXPERIENCE_COLUMNS,
  PUBLIC_FAQ_COLUMNS,
  PUBLIC_GALLERY_ITEM_COLUMNS,
  PUBLIC_MEDIA_COLUMNS,
} from "./public-selects";
import { getPrimaryPublishedProperty } from "./public-properties";
import {
  getPublishedTranslationsMap,
  pickPublishedTranslation,
} from "./public-translations";
import type { PublicLocale } from "@/lib/i18n/config";

const SITE_SETTINGS_ENTITY_ID = "00000000-0000-4000-8000-000000000001";
import {
  buildStaticExperiencesData,
  buildStaticGalleryData,
  DEFAULT_BRAND_SETTINGS,
  DEFAULT_PUBLIC_NAVIGATION,
} from "./static-fallback";

type AnyRow = Record<string, unknown>;

function toMediaItem(row: AnyRow | undefined | null): PublicMediaItem | null {
  if (!row) return null;
  const url = resolvePublicMediaUrl(
    {
      source_type: row.source_type as string | null,
      visibility: row.visibility as string | null,
      storage_bucket: row.storage_bucket as string | null,
      storage_path: row.storage_path as string | null,
      public_url: row.public_url as string | null,
    },
    process.env.NEXT_PUBLIC_SUPABASE_URL
  );
  if (!url) return null;
  return {
    id: String(row.id),
    url,
    alt: String(row.alt_text ?? ""),
    caption: (row.caption as string | null) ?? null,
    width: typeof row.width === "number" ? row.width : null,
    height: typeof row.height === "number" ? row.height : null,
  };
}

export const getPublishedGalleryData = cache(async function getPublishedGalleryData(): Promise<PublicGalleryData> {
  if (!isSupabaseConfigured()) {
    return buildStaticGalleryData();
  }

  const supabase = createSupabasePublicClient();

  const [itemsRes, catsRes, propsRes] = await Promise.all([
    supabase
      .from("gallery_items")
      .select(PUBLIC_GALLERY_ITEM_COLUMNS)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("gallery_categories")
      .select("id,slug,name,sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("properties")
      .select("id,slug,name")
      .eq("status", "published"),
  ]);

  if (itemsRes.error) {
    return { items: [], properties: [], source: "supabase" };
  }

  const rawItems = (itemsRes.data ?? []) as unknown as AnyRow[];
  const mediaIds = Array.from(
    new Set(rawItems.map((i) => String(i.media_asset_id)).filter(Boolean))
  );

  const { data: mediaData } =
    mediaIds.length > 0
      ? await supabase
          .from("media_assets")
          .select(PUBLIC_MEDIA_COLUMNS)
          .in("id", mediaIds)
          .eq("visibility", "public_published")
      : { data: [] as AnyRow[] };

  const mediaById = new Map<string, AnyRow>(
    ((mediaData ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
  );
  const catById = new Map<string, AnyRow>(
    ((catsRes.data ?? []) as unknown as AnyRow[]).map((c) => [String(c.id), c])
  );
  const propById = new Map<string, AnyRow>(
    ((propsRes.data ?? []) as unknown as AnyRow[]).map((p) => [String(p.id), p])
  );

  const usedProps = new Map<string, { slug: string; name: string }>();
  const items: PublicGalleryItem[] = [];

  for (const row of rawItems) {
    const media = toMediaItem(mediaById.get(String(row.media_asset_id)));
    if (!media) continue;

    // Exclude gallery items tied to an unpublished/archived property
    const pid = row.property_id ? String(row.property_id) : null;
    const prop = pid ? propById.get(pid) : undefined;
    if (pid && !prop) continue;

    const cat = row.gallery_category_id
      ? catById.get(String(row.gallery_category_id))
      : undefined;

    if (prop) {
      usedProps.set(String(prop.slug), {
        slug: String(prop.slug),
        name: String(prop.name),
      });
    }

    items.push({
      id: String(row.id),
      propertyId: pid,
      propertySlug: prop ? String(prop.slug) : null,
      propertyName: prop ? String(prop.name) : null,
      roomCategoryId: (row.room_category_id as string | null) ?? null,
      categorySlug: cat ? String(cat.slug) : null,
      categoryName: cat ? String(cat.name) : "Gallery",
      src: media.url,
      alt: media.alt || String(row.caption ?? "L'Escale Vanille"),
      caption: String(row.caption ?? media.caption ?? ""),
      featured: Boolean(row.is_featured),
      sortOrder: Number(row.sort_order ?? 0),
    });
  }

  return {
    items,
    properties: Array.from(usedProps.values()),
    source: "supabase",
  };
});

export const getPublishedExperiencesData = cache(async function getPublishedExperiencesData(): Promise<PublicExperiencesData> {
  if (!isSupabaseConfigured()) {
    return buildStaticExperiencesData();
  }

  const supabase = createSupabasePublicClient();

  const [expRes, primaryProperty] = await Promise.all([
    supabase
      .from("experiences")
      .select(PUBLIC_EXPERIENCE_COLUMNS)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    getPrimaryPublishedProperty(),
  ]);

  const rawExps = (expRes.data ?? []) as unknown as AnyRow[];
  const mediaIds = Array.from(
    new Set(
      rawExps
        .map((e) => (e.media_asset_id ? String(e.media_asset_id) : ""))
        .filter(Boolean)
    )
  );

  const [{ data: mediaData }, { data: faqData }] = await Promise.all([
    mediaIds.length > 0
      ? supabase
          .from("media_assets")
          .select(PUBLIC_MEDIA_COLUMNS)
          .in("id", mediaIds)
          .eq("visibility", "public_published")
      : Promise.resolve({ data: [] as AnyRow[] }),
    supabase
      .from("faqs")
      .select(PUBLIC_FAQ_COLUMNS)
      .eq("page_scope", "experiences")
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
  ]);

  const mediaById = new Map<string, AnyRow>(
    ((mediaData ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
  );

  const experiences: PublicExperienceItem[] = rawExps.map((e) => ({
    id: String(e.id),
    slug: String(e.slug),
    title: String(e.title),
    category: (e.category as string | null) ?? null,
    description: (e.description as string | null) ?? null,
    distanceLabel: (e.distance_label as string | null) ?? null,
    travelTimeLabel: (e.travel_time_label as string | null) ?? null,
    directionsUrl: (e.directions_url as string | null) ?? null,
    image: e.media_asset_id
      ? toMediaItem(mediaById.get(String(e.media_asset_id)))
      : null,
    sortOrder: Number(e.sort_order ?? 0),
  }));

  const faqs: PublicFaqItem[] = ((faqData ?? []) as unknown as AnyRow[]).map(
    (f) => ({
      id: String(f.id),
      pageScope: String(f.page_scope),
      question: String(f.question),
      answer: String(f.answer),
      ctaLabel: (f.cta_label as string | null) ?? null,
      ctaHref: (f.cta_href as string | null) ?? null,
      sortOrder: Number(f.sort_order ?? 0),
    })
  );

  return {
    experiences,
    faqs,
    primaryProperty,
    source: "supabase",
  };
});

export const getPublishedNavigation = cache(async function getPublishedNavigation(
  locale: PublicLocale = "en"
): Promise<PublicNavigation> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_PUBLIC_NAVIGATION;
  }

  try {
    const supabase = createSupabasePublicClient();
    const [{ data, error }, tMap] = await Promise.all([
      supabase
        .from("navigation_items")
        .select("id,location,label,href,sort_order")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true }),
      getPublishedTranslationsMap(locale),
    ]);

    if (error || !data || data.length === 0) {
      return DEFAULT_PUBLIC_NAVIGATION;
    }

    const header = [];
    const footerExplore = [];
    const footerLegal = [];

    for (const row of data as unknown as AnyRow[]) {
      const id = String(row.id ?? "");
      const label = pickPublishedTranslation(
        tMap,
        "navigation_item",
        id,
        "label",
        String(row.label)
      );
      const item = { label, href: String(row.href) };
      if (row.location === "header") header.push(item);
      else if (row.location === "footer_explore") footerExplore.push(item);
      else if (row.location === "footer_legal") footerLegal.push(item);
    }

    return {
      header: header.length > 0 ? header : DEFAULT_PUBLIC_NAVIGATION.header,
      footerExplore:
        footerExplore.length > 0
          ? footerExplore
          : DEFAULT_PUBLIC_NAVIGATION.footerExplore,
      footerLegal:
        footerLegal.length > 0
          ? footerLegal
          : DEFAULT_PUBLIC_NAVIGATION.footerLegal,
    };
  } catch {
    return DEFAULT_PUBLIC_NAVIGATION;
  }
});

export const getPublishedBrandSettings = cache(async function getPublishedBrandSettings(
  locale: PublicLocale = "en"
): Promise<PublicBrandSettings> {
  if (!isSupabaseConfigured()) {
    return DEFAULT_BRAND_SETTINGS;
  }

  try {
    const supabase = createSupabasePublicClient();
    const [{ data, error }, tMap] = await Promise.all([
      supabase
        .from("site_settings")
        .select("value")
        .eq("setting_key", "public_brand")
        .eq("is_public", true)
        .maybeSingle(),
      getPublishedTranslationsMap(locale),
    ]);

    if (error || !data) return DEFAULT_BRAND_SETTINGS;
    const val = (data as unknown as AnyRow).value as Record<string, unknown> | null;
    if (!val) return DEFAULT_BRAND_SETTINGS;

    const rawBooking =
      val.bookingComReview &&
      typeof val.bookingComReview === "object" &&
      !Array.isArray(val.bookingComReview)
        ? (val.bookingComReview as Record<string, unknown>)
        : null;
    const fallbackBooking = DEFAULT_BRAND_SETTINGS.bookingComReview!;

    return {
      brandName: String(val.brandName ?? DEFAULT_BRAND_SETTINGS.brandName),
      siteName: String(val.siteName ?? DEFAULT_BRAND_SETTINGS.siteName),
      propertyType: pickPublishedTranslation(
        tMap,
        "site_setting",
        SITE_SETTINGS_ENTITY_ID,
        "property_type",
        String(val.propertyType ?? DEFAULT_BRAND_SETTINGS.propertyType)
      ),
      languagesLabel: pickPublishedTranslation(
        tMap,
        "site_setting",
        SITE_SETTINGS_ENTITY_ID,
        "languages_label",
        String(val.languagesLabel ?? DEFAULT_BRAND_SETTINGS.languagesLabel)
      ),
      tagline: pickPublishedTranslation(
        tMap,
        "site_setting",
        SITE_SETTINGS_ENTITY_ID,
        "tagline",
        String(val.tagline ?? DEFAULT_BRAND_SETTINGS.tagline)
      ),
      bookingComReview: {
        rating:
          typeof rawBooking?.rating === "number" &&
          Number.isFinite(rawBooking.rating) &&
          rawBooking.rating > 0 &&
          rawBooking.rating <= 10
            ? rawBooking.rating
            : fallbackBooking.rating,
        reviewCount:
          typeof rawBooking?.reviewCount === "number" &&
          Number.isInteger(rawBooking.reviewCount) &&
          rawBooking.reviewCount > 0
            ? rawBooking.reviewCount
            : fallbackBooking.reviewCount,
        listingUrl:
          typeof rawBooking?.listingUrl === "string" &&
          rawBooking.listingUrl.startsWith("https://")
            ? rawBooking.listingUrl
            : fallbackBooking.listingUrl,
        enabled:
          typeof rawBooking?.enabled === "boolean"
            ? rawBooking.enabled
            : fallbackBooking.enabled,
      },
    };
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
});

export async function getPublishedSlugRedirect(
  sourcePath: string
): Promise<{ destinationPath: string; statusCode: number } | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("slug_redirects")
      .select("destination_path,status_code")
      .eq("source_path", sourcePath)
      .eq("is_active", true)
      .maybeSingle();

    if (error || !data) return null;
    const row = data as unknown as AnyRow;
    const dest = String(row.destination_path ?? "");
    // Safety: allow only internal relative redirects
    if (!dest.startsWith("/") || dest.startsWith("//")) return null;
    return {
      destinationPath: dest,
      statusCode: Number(row.status_code ?? 301),
    };
  } catch {
    return null;
  }
}

/**
 * Generates sitemap entries strictly from published, non-`noindex` records.
 */
export async function getPublishedSitemapEntries(): Promise<SitemapRouteEntry[]> {
  const staticRoutes: SitemapRouteEntry[] = [
    { path: "/", lastModified: null, priority: 1.0, changeFrequency: "weekly" },
    { path: "/properties", lastModified: null, priority: 0.9, changeFrequency: "weekly" },
    { path: "/rooms", lastModified: null, priority: 0.9, changeFrequency: "weekly" },
    { path: "/experiences", lastModified: null, priority: 0.8, changeFrequency: "monthly" },
    { path: "/gallery", lastModified: null, priority: 0.8, changeFrequency: "monthly" },
    { path: "/about", lastModified: null, priority: 0.7, changeFrequency: "monthly" },
    { path: "/contact", lastModified: null, priority: 0.8, changeFrequency: "monthly" },
  ];

  if (!isSupabaseConfigured()) {
    return [
      ...staticRoutes,
      { path: "/properties/lescale-vanille", lastModified: null, priority: 0.9, changeFrequency: "weekly" },
      { path: "/properties/lescale-vanille/rooms", lastModified: null, priority: 0.85, changeFrequency: "weekly" },
      { path: "/properties/lescale-vanille/rooms/vanira-iti", lastModified: null, priority: 0.8, changeFrequency: "weekly" },
      { path: "/properties/lescale-vanille/rooms/vanira-nui", lastModified: null, priority: 0.8, changeFrequency: "weekly" },
    ];
  }

  const supabase = createSupabasePublicClient();

  const [propsRes, roomsRes, customPagesRes, seoRes] = await Promise.all([
    supabase
      .from("properties")
      .select("id,slug,updated_at")
      .eq("status", "published")
      .order("is_primary", { ascending: false }),
    supabase
      .from("room_categories")
      .select("id,property_id,slug,updated_at")
      .eq("status", "published"),
    supabase
      .from("cms_pages")
      .select("id,slug,updated_at")
      .eq("page_type", "custom")
      .eq("status", "published"),
    supabase
      .from("seo_metadata")
      .select("entity_type,entity_id,noindex")
      .eq("status", "published")
      .eq("noindex", true),
  ]);

  if (propsRes.error) return staticRoutes;

  const noindexProps = new Set<string>();
  const noindexRooms = new Set<string>();
  const noindexPages = new Set<string>();
  for (const row of (seoRes.data ?? []) as unknown as AnyRow[]) {
    if (row.entity_type === "property") noindexProps.add(String(row.entity_id));
    if (row.entity_type === "room_category") noindexRooms.add(String(row.entity_id));
    if (row.entity_type === "cms_page") noindexPages.add(String(row.entity_id));
  }

  const propRows = (propsRes.data ?? []) as unknown as AnyRow[];
  const propById = new Map<string, AnyRow>(propRows.map((p) => [String(p.id), p]));

  const entries: SitemapRouteEntry[] = [...staticRoutes];

  for (const p of propRows) {
    const pid = String(p.id);
    if (noindexProps.has(pid)) continue;
    const slug = String(p.slug);
    const updatedAt = (p.updated_at as string | null) ?? null;
    entries.push({
      path: `/properties/${slug}`,
      lastModified: updatedAt,
      priority: 0.9,
      changeFrequency: "weekly",
    });
    entries.push({
      path: `/properties/${slug}/rooms`,
      lastModified: updatedAt,
      priority: 0.85,
      changeFrequency: "weekly",
    });
  }

  for (const r of (roomsRes.data ?? []) as unknown as AnyRow[]) {
    const rid = String(r.id);
    const pid = String(r.property_id);
    if (noindexProps.has(pid) || noindexRooms.has(rid)) continue;
    const parent = propById.get(pid);
    if (!parent) continue;
    entries.push({
      path: `/properties/${String(parent.slug)}/rooms/${String(r.slug)}`,
      lastModified: (r.updated_at as string | null) ?? null,
      priority: 0.8,
      changeFrequency: "weekly",
    });
  }

  for (const page of (customPagesRes.data ?? []) as unknown as AnyRow[]) {
    const pageId = String(page.id);
    if (noindexPages.has(pageId)) continue;
    const slug = String(page.slug ?? "").trim();
    if (!slug) continue;
    entries.push({
      path: `/${slug}`,
      lastModified: (page.updated_at as string | null) ?? null,
      priority: 0.7,
      changeFrequency: "monthly",
    });
  }

  return entries;
}

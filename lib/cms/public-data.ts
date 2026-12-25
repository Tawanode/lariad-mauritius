import "server-only";

import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { resolvePublicMediaUrl } from "@/lib/media/resolve";
import {
  getPrimaryPublishedProperty,
  getPublishedExperiencesData,
  getPublishedGalleryData,
  getPublishedProperties,
} from "@/lib/repositories";
import {
  getPublishedTranslationsMap,
  pickPublishedTranslation,
  type PublishedTranslationsMap,
} from "@/lib/repositories/public-translations";
import { extractMediaIdsFromSections } from "@/lib/cms/registry";
import {
  normalizeSnapshotSections,
  type CmsPageSeo,
  type CmsRenderData,
  type CmsResolvedMedia,
  type CmsReviewCard,
} from "@/lib/cms/render-types";
import type { CmsSectionPayload } from "@/types/cms";
import type {
  PublicFaqItem,
  PublicMediaItem,
  PublicPropertyDetail,
  PublicRoomSummary,
} from "@/types/domain";
import { PUBLIC_FAQ_COLUMNS, PUBLIC_MEDIA_COLUMNS } from "@/lib/repositories/public-selects";

type AnyRow = Record<string, unknown>;

async function resolvePublicMediaMap(mediaIds: string[]): Promise<Record<string, CmsResolvedMedia>> {
  const uniqueIds = Array.from(new Set(mediaIds.filter(Boolean)));
  if (uniqueIds.length === 0 || !isSupabaseConfigured()) return {};

  const supabase = createSupabasePublicClient();
  const { data } = await supabase
    .from("media_assets")
    .select(PUBLIC_MEDIA_COLUMNS)
    .in("id", uniqueIds)
    .eq("visibility", "public_published");

  const map: Record<string, CmsResolvedMedia> = {};
  for (const row of (data ?? []) as unknown as AnyRow[]) {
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
    if (!url) continue;
    const id = String(row.id);
    map[id] = {
      id,
      url,
      alt: String(row.alt_text ?? ""),
      caption: (row.caption as string | null) ?? null,
    };
  }
  return map;
}

async function fetchPublishedSeoForPage(pageId: string, locale = "en"): Promise<CmsPageSeo | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createSupabasePublicClient();
  const { data } = await supabase
    .from("seo_metadata")
    .select(
      "published_title,published_description,published_og_title,published_og_description,canonical_path,og_media_id,noindex"
    )
    .eq("entity_type", "cms_page")
    .eq("entity_id", pageId)
    .eq("locale", locale)
    .eq("status", "published")
    .maybeSingle();

  if (!data) return null;
  const row = data as unknown as AnyRow;
  let ogImageUrl: string | null = null;
  let ogImageAlt: string | null = null;
  if (typeof row.og_media_id === "string" && row.og_media_id) {
    const mMap = await resolvePublicMediaMap([row.og_media_id]);
    const media = mMap[row.og_media_id];
    if (media) {
      ogImageUrl = media.url;
      ogImageAlt = media.alt || null;
    }
  }
  return {
    title: (row.published_title as string | null) ?? null,
    description: (row.published_description as string | null) ?? null,
    ogTitle: (row.published_og_title as string | null) ?? null,
    ogDescription: (row.published_og_description as string | null) ?? null,
    ogImageUrl,
    ogImageAlt,
    canonicalPath: (row.canonical_path as string | null) ?? null,
    noindex: Boolean(row.noindex),
  };
}

async function fetchPublishedFaqs(): Promise<PublicFaqItem[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createSupabasePublicClient();
  const { data } = await supabase
    .from("faqs")
    .select(PUBLIC_FAQ_COLUMNS)
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  return ((data ?? []) as unknown as AnyRow[]).map((row) => ({
    id: String(row.id),
    propertyId: (row.property_id as string | null) ?? null,
    pageScope: String(row.page_scope ?? "home"),
    question: String(row.question ?? ""),
    answer: String(row.answer ?? ""),
    ctaLabel: (row.cta_label as string | null) ?? null,
    ctaHref: (row.cta_href as string | null) ?? null,
    sortOrder: Number(row.sort_order ?? 0),
  }));
}

async function fetchPublishedReviews(): Promise<CmsReviewCard[]> {
  if (!isSupabaseConfigured()) return [];
  const supabase = createSupabasePublicClient();
  const { data } = await supabase
    .from("reviews")
    .select("id,title,author_name,source_label,quote,rating,sort_order")
    .eq("status", "published")
    .order("sort_order", { ascending: true });

  return ((data ?? []) as unknown as AnyRow[]).map((row) => ({
    id: String(row.id),
    title: String(row.title ?? row.author_name ?? "Guest Highlight"),
    author: String(row.author_name ?? row.source_label ?? "Verified Guest"),
    source: String(row.source_label ?? "Guest Review"),
    quote: String(row.quote ?? ""),
    rating: Number(row.rating ?? 5),
  }));
}

function localizeRoomWithMap(
  room: PublicRoomSummary,
  tMap: PublishedTranslationsMap
): PublicRoomSummary {
  return {
    ...room,
    shortDescription: pickPublishedTranslation(
      tMap,
      "room_category",
      room.id,
      "short_description",
      room.shortDescription ?? ""
    ),
    fullDescription: pickPublishedTranslation(
      tMap,
      "room_category",
      room.id,
      "full_description",
      room.fullDescription ?? ""
    ),
    bedConfiguration: room.bedConfiguration
      ? pickPublishedTranslation(
          tMap,
          "room_category",
          room.id,
          "bed_configuration",
          room.bedConfiguration
        )
      : room.bedConfiguration,
    amenities: room.amenities.map((a) => ({
      ...a,
      name: pickPublishedTranslation(tMap, "amenity", a.id, "name", a.name),
    })),
  };
}

function localizePropertyDetailWithMap(
  prop: PublicPropertyDetail | null,
  tMap: PublishedTranslationsMap
): PublicPropertyDetail | null {
  if (!prop) return null;
  return {
    ...prop,
    shortDescription: pickPublishedTranslation(
      tMap,
      "property",
      prop.id,
      "short_description",
      prop.shortDescription ?? ""
    ),
    fullDescription: pickPublishedTranslation(
      tMap,
      "property",
      prop.id,
      "full_description",
      prop.fullDescription ?? ""
    ),
    bookingCtaLabel: prop.bookingCtaLabel
      ? pickPublishedTranslation(
          tMap,
          "property",
          prop.id,
          "booking_cta_label",
          prop.bookingCtaLabel
        )
      : prop.bookingCtaLabel,
    rooms: prop.rooms.map((r) => localizeRoomWithMap(r, tMap)),
    amenities: prop.amenities.map((a) => ({
      ...a,
      name: pickPublishedTranslation(tMap, "amenity", a.id, "name", a.name),
    })),
  };
}

export async function buildCmsRenderData(params: {
  pageId: string;
  slug: string;
  title: string;
  pageType: string;
  locale?: "en" | "fr";
  versionNumber?: number;
  sections: CmsSectionPayload[];
  seo: CmsPageSeo | null;
  activeProperty?: PublicPropertyDetail | null;
  activeRoom?: PublicRoomSummary | null;
  activeRoomGallery?: PublicMediaItem[];
}): Promise<CmsRenderData> {
  const mediaIds = extractMediaIdsFromSections(params.sections);

  const neededTypes = new Set(params.sections.map((s) => s.sectionType));
  const needsAllProps =
    neededTypes.has("property_grid") ||
    neededTypes.has("property_showcase") ||
    neededTypes.has("contact_enquiry_form");
  const needsPrimaryProp =
    needsAllProps ||
    neededTypes.has("room_showcase") ||
    neededTypes.has("room_listing") ||
    neededTypes.has("amenities_grid") ||
    neededTypes.has("policies_grid") ||
    neededTypes.has("contact_info") ||
    neededTypes.has("location_map") ||
    neededTypes.has("experiences_grid");

  const resolvedLocale = params.locale ?? "en";

  const [mediaMap, propsRes, primaryProp, expRes, galleryRes, faqs, reviews, tMap] =
    await Promise.all([
      resolvePublicMediaMap(mediaIds),
      needsAllProps ? getPublishedProperties() : Promise.resolve({ properties: [], error: null }),
      params.activeProperty
        ? Promise.resolve(params.activeProperty)
        : needsPrimaryProp
          ? getPrimaryPublishedProperty()
          : Promise.resolve(null),
      neededTypes.has("experiences_grid")
        ? getPublishedExperiencesData()
        : Promise.resolve({ experiences: [], source: "supabase" as const }),
      neededTypes.has("gallery_preview") || neededTypes.has("gallery_filterable")
        ? getPublishedGalleryData()
        : Promise.resolve({ items: [], properties: [], source: "supabase" as const }),
      neededTypes.has("faq_accordion") ? fetchPublishedFaqs() : Promise.resolve([]),
      neededTypes.has("reviews_grid") ? fetchPublishedReviews() : Promise.resolve([]),
      getPublishedTranslationsMap(resolvedLocale),
    ]);

  const hasTranslations = tMap.size > 0;
  const localizedProperties = hasTranslations
    ? propsRes.properties.map((p) => ({
        ...p,
        shortDescription: pickPublishedTranslation(
          tMap,
          "property",
          p.id,
          "short_description",
          p.shortDescription ?? ""
        ),
        bookingCtaLabel: p.bookingCtaLabel
          ? pickPublishedTranslation(
              tMap,
              "property",
              p.id,
              "booking_cta_label",
              p.bookingCtaLabel
            )
          : p.bookingCtaLabel,
        rooms: p.rooms.map((r) => localizeRoomWithMap(r, tMap)),
        amenities: p.amenities.map((a) => ({
          ...a,
          name: pickPublishedTranslation(tMap, "amenity", a.id, "name", a.name),
        })),
      }))
    : propsRes.properties;

  const localizedPrimary = hasTranslations
    ? localizePropertyDetailWithMap(primaryProp, tMap)
    : primaryProp;
  const localizedActiveProp = hasTranslations
    ? localizePropertyDetailWithMap(params.activeProperty ?? null, tMap)
    : params.activeProperty ?? null;
  const localizedActiveRoom =
    hasTranslations && params.activeRoom
      ? localizeRoomWithMap(params.activeRoom, tMap)
      : params.activeRoom ?? null;
  const localizedExperiences = hasTranslations
    ? expRes.experiences.map((e) => ({
        ...e,
        title: pickPublishedTranslation(tMap, "experience", e.id, "title", e.title),
        description: pickPublishedTranslation(
          tMap,
          "experience",
          e.id,
          "description",
          e.description ?? ""
        ),
        category: e.category
          ? pickPublishedTranslation(tMap, "experience", e.id, "category", e.category)
          : e.category,
        distanceLabel: e.distanceLabel
          ? pickPublishedTranslation(
              tMap,
              "experience",
              e.id,
              "distance_label",
              e.distanceLabel
            )
          : e.distanceLabel,
      }))
    : expRes.experiences;
  const localizedFaqs = hasTranslations
    ? faqs.map((f) => ({
        ...f,
        question: pickPublishedTranslation(tMap, "faq", f.id, "question", f.question),
        answer: pickPublishedTranslation(tMap, "faq", f.id, "answer", f.answer),
        ctaLabel: f.ctaLabel
          ? pickPublishedTranslation(tMap, "faq", f.id, "cta_label", f.ctaLabel)
          : f.ctaLabel,
      }))
    : faqs;

  return {
    pageId: params.pageId,
    slug: params.slug,
    title: params.title,
    pageType: params.pageType,
    locale: resolvedLocale,
    versionNumber: params.versionNumber,
    sections: params.sections,
    mediaMap,
    properties: localizedProperties,
    primaryProperty: localizedPrimary,
    activeProperty: localizedActiveProp,
    activeRoom: localizedActiveRoom,
    activeRoomGallery: params.activeRoomGallery ?? [],
    experiences: localizedExperiences,
    gallery: galleryRes,
    faqs: localizedFaqs,
    reviews,
    seo: params.seo,
  };
}

export const getPublishedCmsPageBySlug = cache(async function getPublishedCmsPageBySlug(
  slug: string,
  locale = "en"
): Promise<CmsRenderData | null> {
  if (!isSupabaseConfigured()) return null;

  try {
    const supabase = createSupabasePublicClient();
    const { data: pageData, error: pageError } = await supabase
      .from("cms_pages")
      .select("id,slug,page_type,title,status,property_id,room_category_id")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (pageError || !pageData) return null;
    const page = pageData as unknown as AnyRow;
    const pageId = String(page.id);

    const resolvedLocale: "en" | "fr" = locale === "fr" ? "fr" : "en";
    const [pubRes, seoPrimary] = await Promise.all([
      supabase
        .from("cms_publications")
        .select("version_number,snapshot")
        .eq("page_id", pageId)
        .eq("locale", resolvedLocale)
        .maybeSingle(),
      fetchPublishedSeoForPage(pageId, resolvedLocale),
    ]);

    let pub = pubRes.data as unknown as AnyRow | null;
    let seo = seoPrimary;
    // Graceful fallback to English published content if no French row exists yet
    if (!pub && resolvedLocale === "fr") {
      const [enPubRes, enSeo] = await Promise.all([
        supabase
          .from("cms_publications")
          .select("version_number,snapshot")
          .eq("page_id", pageId)
          .eq("locale", "en")
          .maybeSingle(),
        seoPrimary ? Promise.resolve(seoPrimary) : fetchPublishedSeoForPage(pageId, "en"),
      ]);
      pub = enPubRes.data as unknown as AnyRow | null;
      seo = enSeo;
    }

    if (!pub) return null;
    const sections = normalizeSnapshotSections(pub.snapshot).filter((s) => s.isVisible);

    return buildCmsRenderData({
      pageId,
      slug: String(page.slug),
      title: String(page.title),
      pageType: String(page.page_type),
      locale: resolvedLocale,
      versionNumber: Number(pub.version_number ?? 1),
      sections,
      seo,
    });
  } catch {
    return null;
  }
});

export const getPublishedCustomPageBySlug = cache(async function getPublishedCustomPageBySlug(
  slug: string,
  locale = "en"
): Promise<CmsRenderData | null> {
  if (!isSupabaseConfigured()) return null;

  const supabase = createSupabasePublicClient();
  const { data: pageData, error } = await supabase
    .from("cms_pages")
    .select("id,slug,page_type,title,status")
    .eq("slug", slug)
    .eq("page_type", "custom")
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load CMS page "${slug}": ${error.message}`);
  }
  if (!pageData) return null;
  const page = pageData as unknown as AnyRow;
  const pageId = String(page.id);

  const resolvedLocale: "en" | "fr" = locale === "fr" ? "fr" : "en";
  const [pubRes, seoPrimary] = await Promise.all([
    supabase
      .from("cms_publications")
      .select("version_number,snapshot")
      .eq("page_id", pageId)
      .eq("locale", resolvedLocale)
      .maybeSingle(),
    fetchPublishedSeoForPage(pageId, resolvedLocale),
  ]);

  if (pubRes.error) {
    throw new Error(
      `Failed to load CMS publication for "${slug}": ${pubRes.error.message}`
    );
  }

  let pub = pubRes.data as unknown as AnyRow | null;
  let seo = seoPrimary;
  if (!pub && resolvedLocale === "fr") {
    const [enPubRes, enSeo] = await Promise.all([
      supabase
        .from("cms_publications")
        .select("version_number,snapshot")
        .eq("page_id", pageId)
        .eq("locale", "en")
        .maybeSingle(),
      seoPrimary ? Promise.resolve(seoPrimary) : fetchPublishedSeoForPage(pageId, "en"),
    ]);
    if (enPubRes.error) {
      throw new Error(
        `Failed to load EN fallback CMS publication for "${slug}": ${enPubRes.error.message}`
      );
    }
    pub = enPubRes.data as unknown as AnyRow | null;
    seo = enSeo;
  }

  if (!pub) return null;
  const sections = normalizeSnapshotSections(pub.snapshot).filter((s) => s.isVisible);

  return buildCmsRenderData({
    pageId,
    slug: String(page.slug),
    title: String(page.title),
    pageType: "custom",
    locale: resolvedLocale,
    versionNumber: Number(pub.version_number ?? 1),
    sections,
    seo,
  });
});

/**
 * Resolves the highest-specificity published template for dynamic routes:
 *   1. Room-specific override (`room_category_id`)
 *   2. Property-specific override (`property_id`)
 *   3. Global default template (`property_id IS NULL AND room_category_id IS NULL`)
 */
export async function getPublishedCmsTemplateForEntity(params: {
  templateType:
    | "property_detail_template"
    | "property_rooms_template"
    | "room_detail_template";
  property?: PublicPropertyDetail | null;
  room?: PublicRoomSummary | null;
  roomGallery?: PublicMediaItem[];
  locale?: string;
}): Promise<CmsRenderData | null> {
  if (!isSupabaseConfigured()) return null;
  const locale = params.locale ?? "en";

  try {
    const supabase = createSupabasePublicClient();
    const { data: candidates, error } = await supabase
      .from("cms_pages")
      .select("id,slug,page_type,title,property_id,room_category_id")
      .eq("page_type", params.templateType)
      .eq("status", "published");

    if (error || !candidates || candidates.length === 0) return null;
    const rows = candidates as unknown as AnyRow[];

    const propertyId = params.property?.id ?? null;
    const roomId = params.room?.id ?? null;

    const chosen =
      (roomId && rows.find((r) => String(r.room_category_id ?? "") === roomId)) ||
      (propertyId &&
        rows.find(
          (r) =>
            String(r.property_id ?? "") === propertyId &&
            !r.room_category_id
        )) ||
      rows.find((r) => !r.property_id && !r.room_category_id) ||
      null;

    if (!chosen) return null;
    const pageId = String(chosen.id);

    const resolvedLocale: "en" | "fr" = locale === "fr" ? "fr" : "en";
    const { data: pubData } = await supabase
      .from("cms_publications")
      .select("version_number,snapshot")
      .eq("page_id", pageId)
      .eq("locale", resolvedLocale)
      .maybeSingle();

    let pub = pubData as unknown as AnyRow | null;
    if (!pub && resolvedLocale === "fr") {
      const { data: enPubData } = await supabase
        .from("cms_publications")
        .select("version_number,snapshot")
        .eq("page_id", pageId)
        .eq("locale", "en")
        .maybeSingle();
      pub = enPubData as unknown as AnyRow | null;
    }

    if (!pub) return null;
    const sections = normalizeSnapshotSections(pub.snapshot).filter((s) => s.isVisible);

    return buildCmsRenderData({
      pageId,
      slug: String(chosen.slug),
      title: String(chosen.title),
      pageType: params.templateType,
      locale: resolvedLocale,
      versionNumber: Number(pub.version_number ?? 1),
      sections,
      seo: null,
      activeProperty: params.property ?? null,
      activeRoom: params.room ?? null,
      activeRoomGallery: params.roomGallery ?? [],
    });
  } catch {
    return null;
  }
}

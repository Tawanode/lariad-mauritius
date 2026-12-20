import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  isPlaceholderValue,
  isSmoobuConfigured,
  isSupabaseConfigured,
} from "@/lib/env";
import { canAccessProperty } from "@/lib/auth/roles";
import type { AdminRole, AdminSession } from "@/types/auth";
import type { PublicationStatus } from "@/types/database";
import { attachSignedPreviewUrls, type RawMediaRow } from "./media-service";
import type { AdminMediaAssetItem } from "./types";
import type {
  AdminActivityRow,
  AdminAmenityRow,
  AdminEnquiryRow,
  AdminExperienceListItem,
  AdminFaqRow,
  AdminGalleryCategoryRow,
  AdminGalleryItemRow,
  AdminNavigationRow,
  AdminRedirectRow,
  AdminReviewRow,
  AdminSeoRow,
  AdminSiteSettingsView,
  AdminUserRow,
} from "./phase3b-types";

const MEDIA_SELECT =
  "id, property_id, room_category_id, source_type, visibility, storage_bucket, storage_path, public_url, mime_type, size_bytes, width, height, alt_text, caption, focal_point, created_at, updated_at";

async function loadMediaMap(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  ids: string[]
): Promise<Map<string, AdminMediaAssetItem>> {
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const map = new Map<string, AdminMediaAssetItem>();
  if (unique.length === 0) return map;
  const { data } = await supabase
    .from("media_assets")
    .select(MEDIA_SELECT)
    .in("id", unique);
  const resolved = await attachSignedPreviewUrls(
    supabase,
    (data ?? []) as RawMediaRow[]
  );
  for (const m of resolved) map.set(m.id, m);
  return map;
}

export async function listAdminAmenitiesWithUsage(): Promise<AdminAmenityRow[]> {
  const supabase = await createSupabaseServerClient();
  const [amRes, propJoinRes, roomJoinRes] = await Promise.all([
    supabase
      .from("amenities")
      .select("id, slug, name, category, icon_key, scope, is_archived, updated_at")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase.from("property_amenities").select("amenity_id"),
    supabase.from("room_category_amenities").select("amenity_id"),
  ]);

  const propCounts = new Map<string, number>();
  for (const row of propJoinRes.data ?? []) {
    propCounts.set(row.amenity_id, (propCounts.get(row.amenity_id) ?? 0) + 1);
  }
  const roomCounts = new Map<string, number>();
  for (const row of roomJoinRes.data ?? []) {
    roomCounts.set(row.amenity_id, (roomCounts.get(row.amenity_id) ?? 0) + 1);
  }

  return (amRes.data ?? []).map((a) => ({
    id: a.id,
    slug: a.slug,
    name: a.name,
    category: a.category,
    iconKey: a.icon_key,
    scope: a.scope as AdminAmenityRow["scope"],
    isArchived: Boolean(a.is_archived),
    propertyUsageCount: propCounts.get(a.id) ?? 0,
    roomUsageCount: roomCounts.get(a.id) ?? 0,
    updatedAt: a.updated_at,
  }));
}

export async function listAdminExperiences(): Promise<AdminExperienceListItem[]> {
  const supabase = await createSupabaseServerClient();
  const [expRes, linksRes, propsRes, draftsRes] = await Promise.all([
    supabase
      .from("experiences")
      .select(
        "id, slug, title, category, short_description, description, location_label, distance_label, travel_time_label, transport_info, directions_url, media_asset_id, is_featured, sort_order, status, updated_at"
      )
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_experiences")
      .select("property_id, experience_id, distance_override, travel_time_override"),
    supabase.from("properties").select("id, name"),
    supabase
      .from("content_drafts")
      .select("entity_key, has_unpublished_changes")
      .eq("entity_type", "experience"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const draftMap = new Map(
    (draftsRes.data ?? []).map((d) => [d.entity_key, Boolean(d.has_unpublished_changes)])
  );

  const mediaIds = (expRes.data ?? [])
    .map((e) => e.media_asset_id)
    .filter(Boolean) as string[];
  const mediaMap = await loadMediaMap(supabase, mediaIds);

  const linksByExp = new Map<
    string,
    AdminExperienceListItem["propertyLinks"]
  >();
  for (const l of linksRes.data ?? []) {
    const arr = linksByExp.get(l.experience_id) ?? [];
    arr.push({
      propertyId: l.property_id,
      propertyName: propNames.get(l.property_id) ?? "Property",
      distanceOverride: l.distance_override ?? null,
      travelTimeOverride: l.travel_time_override ?? null,
    });
    linksByExp.set(l.experience_id, arr);
  }

  return (expRes.data ?? []).map((e) => {
    const media = e.media_asset_id ? mediaMap.get(e.media_asset_id) : undefined;
    return {
      id: e.id,
      slug: e.slug,
      title: e.title,
      category: e.category,
      shortDescription: e.short_description ?? null,
      description: e.description,
      locationLabel: e.location_label ?? null,
      distanceLabel: e.distance_label,
      travelTimeLabel: e.travel_time_label,
      transportInfo: e.transport_info ?? null,
      directionsUrl: e.directions_url,
      mediaAssetId: e.media_asset_id,
      imageUrl: media?.previewUrl ?? null,
      imageAlt: media?.altText || e.title,
      isFeatured: Boolean(e.is_featured),
      sortOrder: e.sort_order ?? 0,
      status: e.status as PublicationStatus,
      hasUnpublishedChanges: draftMap.get(e.id) ?? false,
      propertyLinks: linksByExp.get(e.id) ?? [],
      updatedAt: e.updated_at,
    };
  });
}

export async function getAdminExperienceById(
  experienceId: string
): Promise<AdminExperienceListItem | null> {
  const supabase = await createSupabaseServerClient();
  const [expRes, linksRes, propsRes, draftRes] = await Promise.all([
    supabase
      .from("experiences")
      .select(
        "id, slug, title, category, short_description, description, location_label, distance_label, travel_time_label, transport_info, directions_url, media_asset_id, is_featured, sort_order, status, updated_at"
      )
      .eq("id", experienceId)
      .maybeSingle(),
    supabase
      .from("property_experiences")
      .select("property_id, experience_id, distance_override, travel_time_override")
      .eq("experience_id", experienceId),
    supabase.from("properties").select("id, name"),
    supabase
      .from("content_drafts")
      .select("draft_payload, has_unpublished_changes")
      .eq("entity_type", "experience")
      .eq("entity_key", experienceId)
      .maybeSingle(),
  ]);

  const e = expRes.data;
  if (!e) return null;

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const mediaMap = e.media_asset_id
    ? await loadMediaMap(supabase, [e.media_asset_id])
    : new Map<string, AdminMediaAssetItem>();
  const media = e.media_asset_id ? mediaMap.get(e.media_asset_id) : undefined;

  const base: AdminExperienceListItem = {
    id: e.id,
    slug: e.slug,
    title: e.title,
    category: e.category,
    shortDescription: e.short_description ?? null,
    description: e.description,
    locationLabel: e.location_label ?? null,
    distanceLabel: e.distance_label,
    travelTimeLabel: e.travel_time_label,
    transportInfo: e.transport_info ?? null,
    directionsUrl: e.directions_url,
    mediaAssetId: e.media_asset_id,
    imageUrl: media?.previewUrl ?? null,
    imageAlt: media?.altText || e.title,
    isFeatured: Boolean(e.is_featured),
    sortOrder: e.sort_order ?? 0,
    status: e.status as PublicationStatus,
    hasUnpublishedChanges: Boolean(draftRes.data?.has_unpublished_changes),
    propertyLinks: (linksRes.data ?? []).map((l) => ({
      propertyId: l.property_id,
      propertyName: propNames.get(l.property_id) ?? "Property",
      distanceOverride: l.distance_override ?? null,
      travelTimeOverride: l.travel_time_override ?? null,
    })),
    updatedAt: e.updated_at,
  };

  if (draftRes.data?.has_unpublished_changes && draftRes.data.draft_payload) {
    const payload = draftRes.data.draft_payload as Record<string, unknown>;
    return {
      ...base,
      title: typeof payload.title === "string" ? payload.title : base.title,
      slug: typeof payload.slug === "string" ? payload.slug : base.slug,
      category: (payload.category as string | null | undefined) ?? base.category,
      shortDescription:
        (payload.shortDescription as string | null | undefined) ?? base.shortDescription,
      description: (payload.description as string | null | undefined) ?? base.description,
      locationLabel:
        (payload.locationLabel as string | null | undefined) ?? base.locationLabel,
      distanceLabel:
        (payload.distanceLabel as string | null | undefined) ?? base.distanceLabel,
      travelTimeLabel:
        (payload.travelTimeLabel as string | null | undefined) ?? base.travelTimeLabel,
      transportInfo:
        (payload.transportInfo as string | null | undefined) ?? base.transportInfo,
      directionsUrl:
        (payload.directionsUrl as string | null | undefined) ?? base.directionsUrl,
      mediaAssetId:
        (payload.mediaAssetId as string | null | undefined) ?? base.mediaAssetId,
      isFeatured:
        typeof payload.isFeatured === "boolean" ? payload.isFeatured : base.isFeatured,
      hasUnpublishedChanges: true,
    };
  }

  return base;
}

export async function getAdminGalleryManagerData(session: AdminSession): Promise<{
  categories: AdminGalleryCategoryRow[];
  items: AdminGalleryItemRow[];
}> {
  const supabase = await createSupabaseServerClient();
  const [catsRes, itemsRes, propsRes, roomsRes] = await Promise.all([
    supabase
      .from("gallery_categories")
      .select("id, slug, name, sort_order, is_visible, is_archived")
      .order("sort_order", { ascending: true }),
    supabase
      .from("gallery_items")
      .select(
        "id, property_id, room_category_id, gallery_category_id, media_asset_id, caption, is_featured, sort_order, status, updated_at"
      )
      .order("sort_order", { ascending: true }),
    supabase.from("properties").select("id, name"),
    supabase.from("room_categories").select("id, name"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const roomNames = new Map((roomsRes.data ?? []).map((r) => [r.id, r.name]));
  const catNames = new Map((catsRes.data ?? []).map((c) => [c.id, c.name]));

  const visibleItems = (itemsRes.data ?? []).filter((i) => {
    if (!i.property_id) return session.profile.role === "super_admin";
    return canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      i.property_id,
      session.profile.isActive
    );
  });

  const mediaMap = await loadMediaMap(
    supabase,
    visibleItems.map((i) => i.media_asset_id)
  );

  const countByCat = new Map<string, number>();
  for (const i of itemsRes.data ?? []) {
    if (i.gallery_category_id) {
      countByCat.set(
        i.gallery_category_id,
        (countByCat.get(i.gallery_category_id) ?? 0) + 1
      );
    }
  }

  return {
    categories: (catsRes.data ?? []).map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      sortOrder: c.sort_order ?? 0,
      isVisible: Boolean(c.is_visible),
      isArchived: Boolean(c.is_archived),
      itemCount: countByCat.get(c.id) ?? 0,
    })),
    items: visibleItems.map((i) => {
      const m = mediaMap.get(i.media_asset_id);
      return {
        id: i.id,
        propertyId: i.property_id,
        propertyName: i.property_id ? propNames.get(i.property_id) ?? null : null,
        roomCategoryId: i.room_category_id,
        roomCategoryName: i.room_category_id
          ? roomNames.get(i.room_category_id) ?? null
          : null,
        galleryCategoryId: i.gallery_category_id,
        galleryCategoryName: i.gallery_category_id
          ? catNames.get(i.gallery_category_id) ?? null
          : null,
        mediaAssetId: i.media_asset_id,
        imageUrl: m?.previewUrl ?? null,
        imageAlt: m?.altText || i.caption || "Gallery image",
        caption: i.caption,
        isFeatured: Boolean(i.is_featured),
        sortOrder: i.sort_order ?? 0,
        status: i.status as PublicationStatus,
        updatedAt: i.updated_at,
      };
    }),
  };
}

export async function listAdminReviews(
  session: AdminSession
): Promise<AdminReviewRow[]> {
  const supabase = await createSupabaseServerClient();
  const [res, propsRes, draftsRes] = await Promise.all([
    supabase
      .from("reviews")
      .select(
        "id, property_id, title, author_name, source_label, source_url, review_date, quote, rating, language, is_featured, sort_order, status, updated_at"
      )
      .order("sort_order", { ascending: true }),
    supabase.from("properties").select("id, name"),
    supabase
      .from("content_drafts")
      .select("entity_key, has_unpublished_changes")
      .eq("entity_type", "review"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const draftMap = new Map(
    (draftsRes.data ?? []).map((d) => [d.entity_key, Boolean(d.has_unpublished_changes)])
  );

  return (res.data ?? [])
    .filter((r) => {
      if (!r.property_id) return session.profile.role === "super_admin";
      return canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        r.property_id,
        session.profile.isActive
      );
    })
    .map((r) => ({
      id: r.id,
      propertyId: r.property_id,
      propertyName: r.property_id ? propNames.get(r.property_id) ?? null : null,
      title: r.title,
      authorName: r.author_name,
      sourceLabel: r.source_label,
      sourceUrl: r.source_url ?? null,
      reviewDate: r.review_date ?? null,
      quote: r.quote,
      rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
      language: r.language === "fr" ? "fr" : "en",
      isFeatured: Boolean(r.is_featured),
      sortOrder: r.sort_order ?? 0,
      status: r.status as PublicationStatus,
      hasUnpublishedChanges: draftMap.get(r.id) ?? false,
      updatedAt: r.updated_at,
    }));
}

export async function listAdminFaqs(session: AdminSession): Promise<AdminFaqRow[]> {
  const supabase = await createSupabaseServerClient();
  const [res, propsRes, draftsRes] = await Promise.all([
    supabase
      .from("faqs")
      .select(
        "id, property_id, room_category_id, page_scope, category, question, answer, cta_label, cta_href, language, sort_order, status, updated_at"
      )
      .order("page_scope", { ascending: true })
      .order("sort_order", { ascending: true }),
    supabase.from("properties").select("id, name"),
    supabase
      .from("content_drafts")
      .select("entity_key, has_unpublished_changes")
      .eq("entity_type", "faq"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const draftMap = new Map(
    (draftsRes.data ?? []).map((d) => [d.entity_key, Boolean(d.has_unpublished_changes)])
  );

  return (res.data ?? [])
    .filter((f) => {
      if (!f.property_id) return true;
      return canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        f.property_id,
        session.profile.isActive
      );
    })
    .map((f) => ({
      id: f.id,
      propertyId: f.property_id,
      propertyName: f.property_id ? propNames.get(f.property_id) ?? null : "Global",
      roomCategoryId: f.room_category_id ?? null,
      pageScope: f.page_scope,
      category: f.category ?? null,
      question: f.question,
      answer: f.answer,
      ctaLabel: f.cta_label,
      ctaHref: f.cta_href,
      language: f.language === "fr" ? "fr" : "en",
      sortOrder: f.sort_order ?? 0,
      status: f.status as PublicationStatus,
      hasUnpublishedChanges: draftMap.get(f.id) ?? false,
      updatedAt: f.updated_at,
    }));
}

export async function listAdminEnquiries(
  session: AdminSession
): Promise<AdminEnquiryRow[]> {
  const supabase = await createSupabaseServerClient();
  const [res, propsRes, roomsRes] = await Promise.all([
    supabase
      .from("enquiries")
      .select(
        "id, property_id, room_category_id, enquiry_type, full_name, email, phone, check_in, check_out, adults, children, message, channel, status, internal_notes, created_at, updated_at"
      )
      .order("created_at", { ascending: false }),
    supabase.from("properties").select("id, name"),
    supabase.from("room_categories").select("id, name"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const roomNames = new Map((roomsRes.data ?? []).map((r) => [r.id, r.name]));

  return (res.data ?? [])
    .filter((e) => {
      if (session.profile.role === "super_admin") return true;
      if (!e.property_id) return false;
      return canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        e.property_id,
        session.profile.isActive
      );
    })
    .map((e) => ({
      id: e.id,
      propertyId: e.property_id,
      propertyName: e.property_id ? propNames.get(e.property_id) ?? null : null,
      roomCategoryId: e.room_category_id,
      roomCategoryName: e.room_category_id
        ? roomNames.get(e.room_category_id) ?? null
        : null,
      enquiryType: e.enquiry_type as "accommodation" | "general",
      fullName: e.full_name,
      email: e.email,
      phone: e.phone,
      checkIn: e.check_in,
      checkOut: e.check_out,
      adults: e.adults,
      children: e.children,
      message: e.message,
      channel: e.channel,
      status: e.status as AdminEnquiryRow["status"],
      internalNotes: e.internal_notes,
      createdAt: e.created_at,
      updatedAt: e.updated_at,
    }));
}

export async function getAdminEnquiryById(
  session: AdminSession,
  enquiryId: string
): Promise<AdminEnquiryRow | null> {
  const supabase = await createSupabaseServerClient();
  const { data: e } = await supabase
    .from("enquiries")
    .select(
      "id, property_id, room_category_id, enquiry_type, full_name, email, phone, check_in, check_out, adults, children, message, channel, status, internal_notes, created_at, updated_at"
    )
    .eq("id", enquiryId)
    .maybeSingle();

  if (!e) return null;
  if (session.profile.role !== "super_admin") {
    if (
      !e.property_id ||
      !canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        e.property_id,
        session.profile.isActive
      )
    ) {
      return null;
    }
  }

  const [propRes, roomRes] = await Promise.all([
    e.property_id
      ? supabase.from("properties").select("name").eq("id", e.property_id).maybeSingle()
      : Promise.resolve({ data: null }),
    e.room_category_id
      ? supabase
          .from("room_categories")
          .select("name")
          .eq("id", e.room_category_id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  return {
    id: e.id,
    propertyId: e.property_id,
    propertyName: propRes.data?.name ?? null,
    roomCategoryId: e.room_category_id,
    roomCategoryName: roomRes.data?.name ?? null,
    enquiryType: e.enquiry_type as "accommodation" | "general",
    fullName: e.full_name,
    email: e.email,
    phone: e.phone,
    checkIn: e.check_in,
    checkOut: e.check_out,
    adults: e.adults,
    children: e.children,
    message: e.message,
    channel: e.channel,
    status: e.status as AdminEnquiryRow["status"],
    internalNotes: e.internal_notes,
    createdAt: e.created_at,
    updatedAt: e.updated_at,
  };
}

export async function getAdminSeoManagerData(session: AdminSession): Promise<{
  rows: AdminSeoRow[];
  redirects: AdminRedirectRow[];
  duplicateTitles: string[];
  duplicateDescriptions: string[];
  missingAltMediaCount: number;
  sitemapPaths: string[];
}> {
  const supabase = await createSupabaseServerClient();
  const [seoRes, pagesRes, propsRes, roomsRes, redirectsRes, mediaAltRes] =
    await Promise.all([
      supabase
        .from("seo_metadata")
        .select(
          "id, entity_type, entity_id, locale, draft_title, draft_description, draft_og_title, draft_og_description, published_title, published_description, published_og_title, published_og_description, canonical_path, og_media_id, noindex, status"
        ),
      supabase.from("cms_pages").select("id, slug, title, page_type, property_id, status"),
      supabase.from("properties").select("id, slug, name, status"),
      supabase.from("room_categories").select("id, property_id, slug, name, status"),
      supabase
        .from("slug_redirects")
        .select("id, source_path, destination_path, status_code, is_active, updated_at")
        .order("updated_at", { ascending: false }),
      supabase
        .from("media_assets")
        .select("id", { count: "exact", head: true })
        .eq("visibility", "public_published")
        .or("alt_text.is.null,alt_text.eq."),
    ]);

  const propsById = new Map((propsRes.data ?? []).map((p) => [p.id, p]));
  const seoByEntity = new Map(
    (seoRes.data ?? []).map((s) => [`${s.entity_type}:${s.entity_id}:${s.locale}`, s])
  );
  const ogIds = (seoRes.data ?? [])
    .map((s) => s.og_media_id)
    .filter(Boolean) as string[];
  const ogMap = await loadMediaMap(supabase, ogIds);

  const rows: AdminSeoRow[] = [];

  for (const page of pagesRes.data ?? []) {
    if (
      page.property_id &&
      !canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        page.property_id,
        session.profile.isActive
      )
    ) {
      continue;
    }
    if (!page.property_id && session.profile.role !== "super_admin") continue;
    const seo = seoByEntity.get(`cms_page:${page.id}:en`);
    const ogMedia = seo?.og_media_id ? ogMap.get(seo.og_media_id) : undefined;
    rows.push({
      id: seo?.id ?? null,
      entityType: "cms_page",
      entityId: page.id,
      entityLabel: `Page: ${page.title}`,
      entityPath: page.slug === "home" ? "/" : `/${page.slug}`,
      locale: "en",
      draftTitle: seo?.draft_title ?? null,
      draftDescription: seo?.draft_description ?? null,
      draftOgTitle: seo?.draft_og_title ?? null,
      draftOgDescription: seo?.draft_og_description ?? null,
      publishedTitle: seo?.published_title ?? null,
      publishedDescription: seo?.published_description ?? null,
      publishedOgTitle: seo?.published_og_title ?? null,
      publishedOgDescription: seo?.published_og_description ?? null,
      canonicalPath: seo?.canonical_path ?? null,
      ogMediaId: seo?.og_media_id ?? null,
      ogImageUrl: ogMedia?.previewUrl ?? null,
      noindex: Boolean(seo?.noindex),
      status: (seo?.status as PublicationStatus) ?? "draft",
      hasUnpublishedChanges: Boolean(
        seo &&
          (seo.draft_title !== seo.published_title ||
            seo.draft_description !== seo.published_description ||
            seo.draft_og_title !== seo.published_og_title ||
            seo.draft_og_description !== seo.published_og_description)
      ),
    });
  }

  for (const p of propsRes.data ?? []) {
    if (
      !canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        p.id,
        session.profile.isActive
      )
    ) {
      continue;
    }
    const seo = seoByEntity.get(`property:${p.id}:en`);
    const ogMedia = seo?.og_media_id ? ogMap.get(seo.og_media_id) : undefined;
    rows.push({
      id: seo?.id ?? null,
      entityType: "property",
      entityId: p.id,
      entityLabel: `Property: ${p.name}`,
      entityPath: `/properties/${p.slug}`,
      locale: "en",
      draftTitle: seo?.draft_title ?? null,
      draftDescription: seo?.draft_description ?? null,
      draftOgTitle: seo?.draft_og_title ?? null,
      draftOgDescription: seo?.draft_og_description ?? null,
      publishedTitle: seo?.published_title ?? null,
      publishedDescription: seo?.published_description ?? null,
      publishedOgTitle: seo?.published_og_title ?? null,
      publishedOgDescription: seo?.published_og_description ?? null,
      canonicalPath: seo?.canonical_path ?? null,
      ogMediaId: seo?.og_media_id ?? null,
      ogImageUrl: ogMedia?.previewUrl ?? null,
      noindex: Boolean(seo?.noindex),
      status: (seo?.status as PublicationStatus) ?? "draft",
      hasUnpublishedChanges: Boolean(
        seo &&
          (seo.draft_title !== seo.published_title ||
            seo.draft_description !== seo.published_description ||
            seo.draft_og_title !== seo.published_og_title ||
            seo.draft_og_description !== seo.published_og_description)
      ),
    });
  }

  for (const r of roomsRes.data ?? []) {
    if (
      !canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        r.property_id,
        session.profile.isActive
      )
    ) {
      continue;
    }
    const prop = propsById.get(r.property_id);
    const seo = seoByEntity.get(`room_category:${r.id}:en`);
    const ogMedia = seo?.og_media_id ? ogMap.get(seo.og_media_id) : undefined;
    rows.push({
      id: seo?.id ?? null,
      entityType: "room_category",
      entityId: r.id,
      entityLabel: `Room: ${r.name}${prop ? ` (${prop.name})` : ""}`,
      entityPath: prop ? `/properties/${prop.slug}/rooms/${r.slug}` : `/rooms/${r.slug}`,
      locale: "en",
      draftTitle: seo?.draft_title ?? null,
      draftDescription: seo?.draft_description ?? null,
      draftOgTitle: seo?.draft_og_title ?? null,
      draftOgDescription: seo?.draft_og_description ?? null,
      publishedTitle: seo?.published_title ?? null,
      publishedDescription: seo?.published_description ?? null,
      publishedOgTitle: seo?.published_og_title ?? null,
      publishedOgDescription: seo?.published_og_description ?? null,
      canonicalPath: seo?.canonical_path ?? null,
      ogMediaId: seo?.og_media_id ?? null,
      ogImageUrl: ogMedia?.previewUrl ?? null,
      noindex: Boolean(seo?.noindex),
      status: (seo?.status as PublicationStatus) ?? "draft",
      hasUnpublishedChanges: Boolean(
        seo &&
          (seo.draft_title !== seo.published_title ||
            seo.draft_description !== seo.published_description ||
            seo.draft_og_title !== seo.published_og_title ||
            seo.draft_og_description !== seo.published_og_description)
      ),
    });
  }

  const titleCounts = new Map<string, number>();
  const descCounts = new Map<string, number>();
  for (const row of rows) {
    const t = (row.draftTitle || row.publishedTitle || "").trim().toLowerCase();
    const d = (row.draftDescription || row.publishedDescription || "").trim().toLowerCase();
    if (t) titleCounts.set(t, (titleCounts.get(t) ?? 0) + 1);
    if (d) descCounts.set(d, (descCounts.get(d) ?? 0) + 1);
  }

  const sitemapPaths = [
    "/",
    "/properties",
    "/rooms",
    "/experiences",
    "/gallery",
    "/about",
    "/contact",
  ];
  for (const p of propsRes.data ?? []) {
    if (p.status === "published") {
      sitemapPaths.push(`/properties/${p.slug}`, `/properties/${p.slug}/rooms`);
      for (const r of roomsRes.data ?? []) {
        if (r.property_id === p.id && r.status === "published") {
          sitemapPaths.push(`/properties/${p.slug}/rooms/${r.slug}`);
        }
      }
    }
  }

  return {
    rows,
    redirects: (redirectsRes.data ?? []).map((rd) => ({
      id: rd.id,
      sourcePath: rd.source_path,
      destinationPath: rd.destination_path,
      statusCode: rd.status_code as AdminRedirectRow["statusCode"],
      isActive: Boolean(rd.is_active),
      updatedAt: rd.updated_at,
    })),
    duplicateTitles: Array.from(titleCounts.entries())
      .filter(([, c]) => c > 1)
      .map(([t]) => t),
    duplicateDescriptions: Array.from(descCounts.entries())
      .filter(([, c]) => c > 1)
      .map(([d]) => d),
    missingAltMediaCount: mediaAltRes.count ?? 0,
    sitemapPaths,
  };
}

export async function getAdminNavigationManagerData(): Promise<{
  items: AdminNavigationRow[];
  hasUnpublishedChanges: boolean;
}> {
  const supabase = await createSupabaseServerClient();
  const [navRes, propsRes, draftRes] = await Promise.all([
    supabase
      .from("navigation_items")
      .select("id, location, label, href, sort_order, is_visible")
      .order("location", { ascending: true })
      .order("sort_order", { ascending: true }),
    supabase.from("properties").select("slug, status"),
    supabase
      .from("content_drafts")
      .select("draft_payload, has_unpublished_changes")
      .eq("entity_type", "navigation")
      .eq("entity_key", "global")
      .maybeSingle(),
  ]);

  const propStatusBySlug = new Map(
    (propsRes.data ?? []).map((p) => [p.slug, p.status])
  );

  const rawItems: Array<Record<string, unknown>> =
    draftRes.data?.has_unpublished_changes &&
    Array.isArray((draftRes.data.draft_payload as { items?: unknown[] })?.items)
      ? ((draftRes.data.draft_payload as { items: Array<Record<string, unknown>> }).items)
      : ((navRes.data ?? []) as Array<Record<string, unknown>>);

  const items: AdminNavigationRow[] = rawItems.map((row, idx) => {
    const href = String(row.href ?? "/");
    let warning: string | null = null;
    const match = href.match(/^\/properties\/([a-z0-9-]+)/);
    if (match) {
      const status = propStatusBySlug.get(match[1]);
      if (!status) warning = `Target property "/properties/${match[1]}" not found.`;
      else if (status !== "published") {
        warning = `Target property is ${status} (not publicly visible).`;
      }
    }
    return {
      id: String(row.id ?? `draft-${idx}`),
      location: String(row.location ?? "header") as AdminNavigationRow["location"],
      label: String(row.label ?? ""),
      href,
      sortOrder: Number(row.sort_order ?? row.sortOrder ?? idx),
      isVisible: Boolean(row.is_visible ?? row.isVisible ?? true),
      warning,
    };
  });

  return {
    items,
    hasUnpublishedChanges: Boolean(draftRes.data?.has_unpublished_changes),
  };
}

export async function getAdminSiteSettingsData(): Promise<AdminSiteSettingsView> {
  const supabase = await createSupabaseServerClient();
  const [settingsRes, draftRes] = await Promise.all([
    supabase
      .from("site_settings")
      .select("setting_key, value")
      .in("setting_key", ["public_brand", "global_config"]),
    supabase
      .from("content_drafts")
      .select("draft_payload, has_unpublished_changes")
      .eq("entity_type", "site_settings")
      .eq("entity_key", "global")
      .maybeSingle(),
  ]);

  const byKey = new Map(
    (settingsRes.data ?? []).map((s) => [s.setting_key, (s.value ?? {}) as Record<string, unknown>])
  );
  const brand = byKey.get("public_brand") ?? {};
  const global = byKey.get("global_config") ?? {};
  const draft =
    draftRes.data?.has_unpublished_changes && draftRes.data.draft_payload
      ? (draftRes.data.draft_payload as Record<string, unknown>)
      : {};

  const pick = <T,>(key: string, fallback: T): T =>
    draft[key] !== undefined ? (draft[key] as T) : (fallback as T);

  const secretKeyRaw = process.env.SUPABASE_SECRET_KEY?.trim();

  return {
    brandName: pick("brandName", String(brand.brandName ?? "L'Escale Vanille")),
    siteName: pick("siteName", String(brand.siteName ?? "L'Escale Vanille Tahiti")),
    propertyType: pick("propertyType", String(brand.propertyType ?? "")),
    languagesLabel: pick("languagesLabel", String(brand.languagesLabel ?? "English and French")),
    tagline: pick("tagline", String(brand.tagline ?? "")),
    logoMediaId: pick("logoMediaId", (global.logoMediaId as string | null) ?? null),
    footerLogoMediaId: pick(
      "footerLogoMediaId",
      (global.footerLogoMediaId as string | null) ?? null
    ),
    faviconMediaId: pick("faviconMediaId", (global.faviconMediaId as string | null) ?? null),
    defaultOgMediaId: pick("defaultOgMediaId", (global.defaultOgMediaId as string | null) ?? null),
    globalPhone: pick("globalPhone", String(global.globalPhone ?? "")),
    globalWhatsApp: pick("globalWhatsApp", String(global.globalWhatsApp ?? "")),
    globalEmail: pick("globalEmail", String(global.globalEmail ?? "")),
    primaryAddress: pick("primaryAddress", String(global.primaryAddress ?? "")),
    defaultLocale: pick(
      "defaultLocale",
      global.defaultLocale === "fr" ? "fr" : "en"
    ),
    defaultTimezone: pick("defaultTimezone", String(global.defaultTimezone ?? "Pacific/Tahiti")),
    defaultCurrency: pick("defaultCurrency", String(global.defaultCurrency ?? "XPF")),
    dateFormat: pick(
      "dateFormat",
      (["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"].includes(String(global.dateFormat))
        ? String(global.dateFormat)
        : "DD/MM/YYYY") as AdminSiteSettingsView["dateFormat"]
    ),
    defaultSeoTitle: pick("defaultSeoTitle", String(global.defaultSeoTitle ?? "")),
    defaultSeoDescription: pick(
      "defaultSeoDescription",
      String(global.defaultSeoDescription ?? "")
    ),
    defaultCtaLabel: pick("defaultCtaLabel", String(global.defaultCtaLabel ?? "Book Your Stay")),
    privacyPolicySummary: pick(
      "privacyPolicySummary",
      String(global.privacyPolicySummary ?? "")
    ),
    hasUnpublishedChanges: Boolean(draftRes.data?.has_unpublished_changes),
    systemStatus: {
      supabaseConfigured: isSupabaseConfigured(),
      secretKeyConfigured: Boolean(secretKeyRaw && !isPlaceholderValue(secretKeyRaw)),
      smoobuConfigured: isSmoobuConfigured(),
      siteUrlConfigured: Boolean(process.env.NEXT_PUBLIC_SITE_URL?.trim()),
    },
  };
}

export async function listAdminUsersWithAccess(): Promise<AdminUserRow[]> {
  const supabase = await createSupabaseServerClient();
  const [usersRes, accessRes] = await Promise.all([
    supabase
      .from("admin_users")
      .select("id, email, full_name, role, is_active, can_publish, last_login_at, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("user_property_access").select("admin_user_id, property_id"),
  ]);

  const propsByUser = new Map<string, string[]>();
  for (const a of accessRes.data ?? []) {
    const arr = propsByUser.get(a.admin_user_id) ?? [];
    arr.push(a.property_id);
    propsByUser.set(a.admin_user_id, arr);
  }

  return (usersRes.data ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    role: u.role as AdminRole,
    isActive: Boolean(u.is_active),
    canPublish: Boolean(u.can_publish),
    lastLoginAt: u.last_login_at,
    assignedPropertyIds: propsByUser.get(u.id) ?? [],
    createdAt: u.created_at,
  }));
}

export async function listAdminActivityLogs(): Promise<AdminActivityRow[]> {
  const supabase = await createSupabaseServerClient();
  const [logsRes, propsRes, usersRes] = await Promise.all([
    supabase
      .from("activity_logs")
      .select(
        "id, actor_id, action, entity_type, entity_id, property_id, metadata, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(250),
    supabase.from("properties").select("id, name"),
    supabase.from("admin_users").select("id, full_name, email"),
  ]);

  const propNames = new Map((propsRes.data ?? []).map((p) => [p.id, p.name]));
  const actorNames = new Map(
    (usersRes.data ?? []).map((u) => [u.id, u.full_name || u.email])
  );

  return (logsRes.data ?? []).map((l) => ({
    id: l.id,
    actorId: l.actor_id,
    actorLabel: l.actor_id ? actorNames.get(l.actor_id) ?? "Administrator" : "System",
    action: l.action,
    entityType: l.entity_type,
    entityId: l.entity_id,
    propertyId: l.property_id,
    propertyName: l.property_id ? propNames.get(l.property_id) ?? null : null,
    metadata: (l.metadata as Record<string, unknown>) ?? {},
    createdAt: l.created_at,
  }));
}

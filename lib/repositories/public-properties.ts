import "server-only";

import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import { resolvePublicMediaUrl } from "@/lib/media/resolve";
import type { BookingMode } from "@/types/database";
import type {
  PublicAmenityItem,
  PublicContactItem,
  PublicExperienceItem,
  PublicFaqItem,
  PublicGalleryItem,
  PublicMediaItem,
  PublicPolicyItem,
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicReviewItem,
  PublicRoomDetail,
  PublicRoomSummary,
  PublicSeoItem,
} from "@/types/domain";
import {
  PUBLIC_CONTACT_COLUMNS,
  PUBLIC_EXPERIENCE_COLUMNS,
  PUBLIC_FAQ_COLUMNS,
  PUBLIC_GALLERY_ITEM_COLUMNS,
  PUBLIC_MEDIA_COLUMNS,
  PUBLIC_POLICY_COLUMNS,
  PUBLIC_PROPERTY_COLUMNS,
  PUBLIC_REVIEW_COLUMNS,
  PUBLIC_ROOM_CATEGORY_COLUMNS,
  PUBLIC_SEO_COLUMNS,
} from "./public-selects";
import {
  buildStaticPrimaryProperty,
  buildStaticPropertyDetail,
} from "./static-fallback";

type AnyRow = Record<string, unknown>;

function toMediaItem(row: AnyRow | undefined | null): PublicMediaItem | null {
  if (!row) return null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const url = resolvePublicMediaUrl(
    {
      source_type: row.source_type as string | null,
      visibility: row.visibility as string | null,
      storage_bucket: row.storage_bucket as string | null,
      storage_path: row.storage_path as string | null,
      public_url: row.public_url as string | null,
    },
    supabaseUrl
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

function extractPhoneDigits(
  contacts: PublicContactItem[]
): { phone: string | null; phoneDigits: string | null; whatsAppUrl: string | null } {
  const phoneRow = contacts.find((c) => c.contactType === "phone");
  const waRow = contacts.find((c) => c.contactType === "whatsapp");
  const phone = phoneRow?.value ?? null;
  const waDigitsFromUrl = waRow?.value
    ? waRow.value.replace(/\D/g, "")
    : null;
  const digits =
    (waDigitsFromUrl && waDigitsFromUrl.length >= 6 ? waDigitsFromUrl : null) ??
    (phone ? phone.replace(/\D/g, "") : null);
  const whatsAppUrl =
    waRow?.value ?? (digits ? `https://wa.me/${digits}` : null);
  return { phone, phoneDigits: digits, whatsAppUrl };
}

function mapAmenityJoin(
  rows: AnyRow[],
  amenitiesById: Map<string, AnyRow>
): PublicAmenityItem[] {
  const mapped: PublicAmenityItem[] = [];
  for (const row of rows) {
    const am = amenitiesById.get(String(row.amenity_id));
    if (!am) continue;
    mapped.push({
      id: String(am.id),
      slug: String(am.slug),
      name: String(am.name),
      category: String(am.category),
      iconKey: String(am.icon_key),
      scope: am.scope as PublicAmenityItem["scope"],
      sortOrder: Number(row.sort_order ?? 0),
    });
  }
  return mapped.sort((a, b) => a.sortOrder - b.sortOrder);
}

function mapPropertyRow(
  p: AnyRow,
  mediaById: Map<string, AnyRow>,
  contacts: PublicContactItem[],
  rooms: PublicRoomSummary[],
  amenities: PublicAmenityItem[]
): PublicPropertyCard {
  const { phone, phoneDigits, whatsAppUrl } = extractPhoneDigits(contacts);
  const heroMedia = p.hero_media_id
    ? toMediaItem(mediaById.get(String(p.hero_media_id)))
    : null;
  const ogMedia = p.og_media_id
    ? toMediaItem(mediaById.get(String(p.og_media_id)))
    : heroMedia;

  return {
    id: String(p.id),
    slug: String(p.slug),
    name: String(p.name),
    legalName: (p.legal_name as string | null) ?? null,
    licenceNumber: (p.licence_number as string | null) ?? null,
    isPrimary: Boolean(p.is_primary),
    timezone: String(p.timezone ?? "Pacific/Tahiti"),
    currency: String(p.currency ?? "XPF"),
    shortDescription: (p.short_description as string | null) ?? null,
    fullDescription: (p.full_description as string | null) ?? null,
    addressLine: (p.address_line as string | null) ?? null,
    city: (p.city as string | null) ?? null,
    region: (p.region as string | null) ?? null,
    postalCode: (p.postal_code as string | null) ?? null,
    countryCode: String(p.country_code ?? "PF"),
    latitude: typeof p.latitude === "number" ? p.latitude : null,
    longitude: typeof p.longitude === "number" ? p.longitude : null,
    googleMapsUrl: (p.google_maps_url as string | null) ?? null,
    googleMapsEmbedUrl: (p.google_maps_embed_url as string | null) ?? null,
    languages: Array.isArray(p.languages) ? p.languages.map(String) : ["en", "fr"],
    checkInPolicy: (p.check_in_policy as string | null) ?? null,
    checkOutPolicy: (p.check_out_policy as string | null) ?? null,
    bookingMode: (p.booking_mode as BookingMode) ?? "enquiry_only",
    smoobuBookingUrl: (p.smoobu_booking_url as string | null) ?? null,
    smoobuEmbedUrl: (p.smoobu_embed_url as string | null) ?? null,
    bookingCtaLabel: (p.booking_cta_label as string | null) ?? null,
    enquiryFallbackEnabled:
      typeof p.enquiry_fallback_enabled === "boolean"
        ? p.enquiry_fallback_enabled
        : true,
    heroImage: heroMedia,
    ogImage: ogMedia,
    phone,
    phoneDigits,
    whatsAppUrl,
    rooms,
    amenities,
  };
}

async function fetchRoomSmoobuMappingsMap(
  supabase: ReturnType<typeof createSupabasePublicClient>
): Promise<Map<string, string>> {
  try {
    const { data, error } = await supabase.rpc("get_public_room_smoobu_mappings", {}, { get: true });
    if (error || !Array.isArray(data)) return new Map();
    const map = new Map<string, string>();
    for (const row of data as Array<{
      room_category_id?: unknown;
      external_accommodation_id?: unknown;
    }>) {
      if (row.room_category_id && row.external_accommodation_id) {
        map.set(
          String(row.room_category_id),
          String(row.external_accommodation_id).trim()
        );
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

function mapRoomRow(
  r: AnyRow,
  propertySlug: string,
  mediaById: Map<string, AnyRow>,
  amenities: PublicAmenityItem[],
  verifiedSmoobuApartmentId: string | null = null
): PublicRoomSummary {
  const hero = r.hero_media_id
    ? toMediaItem(mediaById.get(String(r.hero_media_id)))
    : null;
  return {
    id: String(r.id),
    propertyId: String(r.property_id),
    propertySlug,
    slug: String(r.slug),
    name: String(r.name),
    maxGuests: Number(r.max_guests ?? 2),
    maxAdults: typeof r.max_adults === "number" ? r.max_adults : null,
    maxChildren: typeof r.max_children === "number" ? r.max_children : null,
    bedConfiguration: (r.bed_configuration as string | null) ?? null,
    categoryLabel: (r.category_label as string | null) ?? null,
    bedroomCount:
      typeof r.bedroom_count === "number"
        ? r.bedroom_count
        : r.bedroom_count != null
          ? Number(r.bedroom_count)
          : null,
    bathroomCount:
      typeof r.bathroom_count === "number"
        ? r.bathroom_count
        : r.bathroom_count != null
          ? Number(r.bathroom_count)
          : null,
    sizeSqm: typeof r.size_sqm === "number" ? Number(r.size_sqm) : null,
    shortDescription: (r.short_description as string | null) ?? null,
    fullDescription: (r.full_description as string | null) ?? null,
    bookingUrlOverride: (r.booking_url_override as string | null) ?? null,
    verifiedSmoobuApartmentId,
    sortOrder: Number(r.sort_order ?? 0),
    heroImage: hero,
    amenities,
  };
}

/**
 * Fetches all published properties with their contacts, published rooms,
 * amenities, and hero media using batched queries (zero N+1).
 */
export const getPublishedProperties = cache(async function getPublishedProperties(): Promise<{
  properties: PublicPropertyCard[];
  source: "supabase" | "static_fallback";
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return {
      properties: [buildStaticPrimaryProperty()],
      source: "static_fallback",
    };
  }

  const supabase = createSupabasePublicClient();

  const { data: propRows, error: propError } = await supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_COLUMNS)
    .eq("status", "published")
    .order("is_primary", { ascending: false })
    .order("name", { ascending: true });

  if (propError) {
    return {
      properties: [],
      source: "supabase",
      error: "database_unavailable",
    };
  }

  const properties = (propRows ?? []) as unknown as AnyRow[];
  if (properties.length === 0) {
    return { properties: [], source: "supabase" };
  }

  const propertyIds = properties.map((p) => String(p.id));

  const [contactsRes, roomsRes, propAmRes, amenitiesRes] = await Promise.all([
    supabase
      .from("property_contacts")
      .select(PUBLIC_CONTACT_COLUMNS)
      .in("property_id", propertyIds)
      .eq("is_public", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("room_categories")
      .select(PUBLIC_ROOM_CATEGORY_COLUMNS)
      .in("property_id", propertyIds)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_amenities")
      .select("property_id,amenity_id,sort_order")
      .in("property_id", propertyIds)
      .order("sort_order", { ascending: true }),
    supabase
      .from("amenities")
      .select("id,slug,name,category,icon_key,scope"),
  ]);

  const roomRows = (roomsRes.data ?? []) as unknown as AnyRow[];
  const roomIds = roomRows.map((r) => String(r.id));

  const mediaIds = new Set<string>();
  for (const p of properties) {
    if (p.hero_media_id) mediaIds.add(String(p.hero_media_id));
    if (p.og_media_id) mediaIds.add(String(p.og_media_id));
  }
  for (const r of roomRows) {
    if (r.hero_media_id) mediaIds.add(String(r.hero_media_id));
  }

  const [mediaRes, roomAmRes, smoobuMappings] = await Promise.all([
    mediaIds.size > 0
      ? supabase
          .from("media_assets")
          .select(PUBLIC_MEDIA_COLUMNS)
          .in("id", Array.from(mediaIds))
          .eq("visibility", "public_published")
      : Promise.resolve({ data: [] as AnyRow[] }),
    roomIds.length > 0
      ? supabase
          .from("room_category_amenities")
          .select("room_category_id,amenity_id,sort_order")
          .in("room_category_id", roomIds)
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] as AnyRow[] }),
    fetchRoomSmoobuMappingsMap(supabase),
  ]);

  const mediaById = new Map<string, AnyRow>(
    ((mediaRes.data ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
  );
  const amenitiesById = new Map<string, AnyRow>(
    ((amenitiesRes.data ?? []) as unknown as AnyRow[]).map((a) => [String(a.id), a])
  );

  const contactsByProp = new Map<string, PublicContactItem[]>();
  for (const c of (contactsRes.data ?? []) as unknown as AnyRow[]) {
    const pid = String(c.property_id);
    const list = contactsByProp.get(pid) ?? [];
    list.push({
      id: String(c.id),
      contactType: c.contact_type as PublicContactItem["contactType"],
      label: String(c.label),
      value: String(c.value),
      isPrimary: Boolean(c.is_primary),
    });
    contactsByProp.set(pid, list);
  }

  const propAmByProp = new Map<string, AnyRow[]>();
  for (const pa of (propAmRes.data ?? []) as unknown as AnyRow[]) {
    const pid = String(pa.property_id);
    const list = propAmByProp.get(pid) ?? [];
    list.push(pa);
    propAmByProp.set(pid, list);
  }

  const roomAmByRoom = new Map<string, AnyRow[]>();
  for (const ra of (roomAmRes.data ?? []) as unknown as AnyRow[]) {
    const rid = String(ra.room_category_id);
    const list = roomAmByRoom.get(rid) ?? [];
    list.push(ra);
    roomAmByRoom.set(rid, list);
  }

  const roomsByProp = new Map<string, PublicRoomSummary[]>();
  for (const r of roomRows) {
    const pid = String(r.property_id);
    const parentProp = properties.find((p) => String(p.id) === pid);
    if (!parentProp) continue;
    const list = roomsByProp.get(pid) ?? [];
    list.push(
      mapRoomRow(
        r,
        String(parentProp.slug),
        mediaById,
        mapAmenityJoin(roomAmByRoom.get(String(r.id)) ?? [], amenitiesById),
        smoobuMappings.get(String(r.id)) ?? null
      )
    );
    roomsByProp.set(pid, list);
  }

  const result = properties.map((p) => {
    const pid = String(p.id);
    return mapPropertyRow(
      p,
      mediaById,
      contactsByProp.get(pid) ?? [],
      roomsByProp.get(pid) ?? [],
      mapAmenityJoin(propAmByProp.get(pid) ?? [], amenitiesById)
    );
  });

  return { properties: result, source: "supabase" };
});

/**
 * Fetches full detail for a single published property by slug.
 * Returns `null` if the property does not exist, is draft, or is archived.
 */
export const getPublishedPropertyBySlug = cache(async function getPublishedPropertyBySlug(
  slug: string
): Promise<PublicPropertyDetail | null> {
  const normalizedSlug = slug.trim().toLowerCase();
  if (!normalizedSlug) return null;

  if (!isSupabaseConfigured()) {
    return normalizedSlug === "lescale-vanille"
      ? buildStaticPropertyDetail()
      : null;
  }

  const supabase = createSupabasePublicClient();

  const { data: propRow, error } = await supabase
    .from("properties")
    .select(PUBLIC_PROPERTY_COLUMNS)
    .eq("slug", normalizedSlug)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    throw new Error(
      `Failed to load property "${normalizedSlug}": ${error.message}`
    );
  }
  if (!propRow) return null;

  const p = propRow as unknown as AnyRow;
  const propertyId = String(p.id);
  const propertySlug = String(p.slug);

  const [
    contactsRes,
    policiesRes,
    roomsRes,
    propAmRes,
    amenitiesRes,
    galleryRes,
    galleryCatsRes,
    propExpRes,
    reviewsRes,
    faqsRes,
    seoRes,
  ] = await Promise.all([
    supabase
      .from("property_contacts")
      .select(PUBLIC_CONTACT_COLUMNS)
      .eq("property_id", propertyId)
      .eq("is_public", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_policies")
      .select(PUBLIC_POLICY_COLUMNS)
      .eq("property_id", propertyId)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("room_categories")
      .select(PUBLIC_ROOM_CATEGORY_COLUMNS)
      .eq("property_id", propertyId)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_amenities")
      .select("property_id,amenity_id,sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase.from("amenities").select("id,slug,name,category,icon_key,scope"),
    supabase
      .from("gallery_items")
      .select(PUBLIC_GALLERY_ITEM_COLUMNS)
      .eq("property_id", propertyId)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("gallery_categories")
      .select("id,slug,name,sort_order")
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_experiences")
      .select("experience_id,sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("reviews")
      .select(PUBLIC_REVIEW_COLUMNS)
      .eq("property_id", propertyId)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("faqs")
      .select(PUBLIC_FAQ_COLUMNS)
      .eq("property_id", propertyId)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("seo_metadata")
      .select(PUBLIC_SEO_COLUMNS)
      .eq("entity_type", "property")
      .eq("entity_id", propertyId)
      .eq("locale", "en")
      .eq("status", "published")
      .maybeSingle(),
  ]);

  const roomRows = (roomsRes.data ?? []) as unknown as AnyRow[];
  const roomIds = roomRows.map((r) => String(r.id));
  const galleryRows = (galleryRes.data ?? []) as unknown as AnyRow[];
  const expLinks = (propExpRes.data ?? []) as unknown as AnyRow[];
  const expIds = expLinks.map((e) => String(e.experience_id));

  const [expRes, roomAmRes] = await Promise.all([
    expIds.length > 0
      ? supabase
          .from("experiences")
          .select(PUBLIC_EXPERIENCE_COLUMNS)
          .in("id", expIds)
          .eq("status", "published")
      : Promise.resolve({ data: [] as AnyRow[] }),
    roomIds.length > 0
      ? supabase
          .from("room_category_amenities")
          .select("room_category_id,amenity_id,sort_order")
          .in("room_category_id", roomIds)
          .order("sort_order", { ascending: true })
      : Promise.resolve({ data: [] as AnyRow[] }),
  ]);

  const expRows = (expRes.data ?? []) as unknown as AnyRow[];
  const seoRow = (seoRes.data ?? null) as unknown as AnyRow | null;

  const mediaIds = new Set<string>();
  if (p.hero_media_id) mediaIds.add(String(p.hero_media_id));
  if (p.og_media_id) mediaIds.add(String(p.og_media_id));
  if (seoRow?.og_media_id) mediaIds.add(String(seoRow.og_media_id));
  for (const r of roomRows) {
    if (r.hero_media_id) mediaIds.add(String(r.hero_media_id));
  }
  for (const g of galleryRows) {
    if (g.media_asset_id) mediaIds.add(String(g.media_asset_id));
  }
  for (const e of expRows) {
    if (e.media_asset_id) mediaIds.add(String(e.media_asset_id));
  }

  const { data: mediaData } =
    mediaIds.size > 0
      ? await supabase
          .from("media_assets")
          .select(PUBLIC_MEDIA_COLUMNS)
          .in("id", Array.from(mediaIds))
          .eq("visibility", "public_published")
      : { data: [] as AnyRow[] };

  const mediaById = new Map<string, AnyRow>(
    ((mediaData ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
  );
  const amenitiesById = new Map<string, AnyRow>(
    ((amenitiesRes.data ?? []) as unknown as AnyRow[]).map((a) => [String(a.id), a])
  );
  const catById = new Map<string, AnyRow>(
    ((galleryCatsRes.data ?? []) as unknown as AnyRow[]).map((c) => [String(c.id), c])
  );

  const contacts: PublicContactItem[] = (
    (contactsRes.data ?? []) as unknown as AnyRow[]
  ).map((c) => ({
    id: String(c.id),
    contactType: c.contact_type as PublicContactItem["contactType"],
    label: String(c.label),
    value: String(c.value),
    isPrimary: Boolean(c.is_primary),
  }));

  const policies: PublicPolicyItem[] = (
    (policiesRes.data ?? []) as unknown as AnyRow[]
  ).map((pol) => ({
    id: String(pol.id),
    categoryKey: String(pol.category_key),
    title: String(pol.title),
    description: String(pol.description),
    iconKey: (pol.icon_key as string | null) ?? null,
    sortOrder: Number(pol.sort_order ?? 0),
  }));

  const roomAmByRoom = new Map<string, AnyRow[]>();
  for (const ra of (roomAmRes.data ?? []) as unknown as AnyRow[]) {
    const rid = String(ra.room_category_id);
    const list = roomAmByRoom.get(rid) ?? [];
    list.push(ra);
    roomAmByRoom.set(rid, list);
  }

  const smoobuMappings = await fetchRoomSmoobuMappingsMap(supabase);
  const rooms: PublicRoomSummary[] = roomRows.map((r) =>
    mapRoomRow(
      r,
      propertySlug,
      mediaById,
      mapAmenityJoin(roomAmByRoom.get(String(r.id)) ?? [], amenitiesById),
      smoobuMappings.get(String(r.id)) ?? null
    )
  );

  const propertyAmenities = mapAmenityJoin(
    (propAmRes.data ?? []) as unknown as AnyRow[],
    amenitiesById
  );

  const card = mapPropertyRow(p, mediaById, contacts, rooms, propertyAmenities);

  const gallery: PublicGalleryItem[] = [];
  for (const g of galleryRows) {
    const media = toMediaItem(mediaById.get(String(g.media_asset_id)));
    if (!media) continue;
    const cat = g.gallery_category_id
      ? catById.get(String(g.gallery_category_id))
      : undefined;
    gallery.push({
      id: String(g.id),
      propertyId,
      propertySlug,
      propertyName: card.name,
      roomCategoryId: (g.room_category_id as string | null) ?? null,
      categorySlug: cat ? String(cat.slug) : null,
      categoryName: cat ? String(cat.name) : "Property",
      src: media.url,
      alt: media.alt || card.name,
      caption: String(g.caption ?? media.caption ?? card.name),
      featured: Boolean(g.is_featured),
      sortOrder: Number(g.sort_order ?? 0),
    });
  }

  const expById = new Map<string, AnyRow>(expRows.map((e) => [String(e.id), e]));
  const experiences: PublicExperienceItem[] = [];
  for (const link of expLinks) {
    const e = expById.get(String(link.experience_id));
    if (!e) continue;
    experiences.push({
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
      sortOrder: Number(link.sort_order ?? 0),
    });
  }

  const reviews: PublicReviewItem[] = (
    (reviewsRes.data ?? []) as unknown as AnyRow[]
  ).map((r) => ({
    id: String(r.id),
    title: (r.title as string | null) ?? null,
    authorName: (r.author_name as string | null) ?? null,
    sourceLabel: (r.source_label as string | null) ?? null,
    quote: String(r.quote),
    rating: typeof r.rating === "number" ? Number(r.rating) : null,
    sortOrder: Number(r.sort_order ?? 0),
  }));

  const faqs: PublicFaqItem[] = ((faqsRes.data ?? []) as unknown as AnyRow[]).map(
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

  const seoOg = seoRow?.og_media_id
    ? toMediaItem(mediaById.get(String(seoRow.og_media_id)))
    : card.ogImage;

  const seo: PublicSeoItem | null = seoRow
    ? {
        title: (seoRow.published_title as string | null) ?? null,
        description: (seoRow.published_description as string | null) ?? null,
        canonicalPath: (seoRow.canonical_path as string | null) ?? null,
        ogImageUrl: seoOg?.url ?? null,
        ogImageAlt: seoOg?.alt ?? card.name,
        noindex: Boolean(seoRow.noindex),
      }
    : null;

  return {
    ...card,
    contacts,
    policies,
    gallery,
    experiences,
    reviews,
    faqs,
    seo,
  };
});

/**
 * Lightweight primary property loader for `app/(public)/layout.tsx`.
 * Fetches ONLY the primary property row, its public contacts, amenities,
 * and hero media (4 small queries instead of `getPublishedPropertyBySlug`'s 15+).
 */
export const getPublicLayoutShellProperty = cache(
  async function getPublicLayoutShellProperty(): Promise<PublicPropertyCard | null> {
    if (!isSupabaseConfigured()) {
      return buildStaticPrimaryProperty();
    }

    const supabase = createSupabasePublicClient();
    const { data: propRow, error } = await supabase
      .from("properties")
      .select(PUBLIC_PROPERTY_COLUMNS)
      .eq("status", "published")
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (error || !propRow) return null;
    const p = propRow as unknown as AnyRow;
    const pid = String(p.id);

    const mediaIds = Array.from(
      new Set(
        [p.hero_media_id, p.og_media_id]
          .filter((id): id is string => typeof id === "string" && Boolean(id))
      )
    );

    const [contactsRes, propAmRes, mediaRes] = await Promise.all([
      supabase
        .from("property_contacts")
        .select(PUBLIC_CONTACT_COLUMNS)
        .eq("property_id", pid)
        .eq("is_public", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("property_amenities")
        .select("amenity_id,sort_order")
        .eq("property_id", pid)
        .order("sort_order", { ascending: true }),
      mediaIds.length > 0
        ? supabase
            .from("media_assets")
            .select(PUBLIC_MEDIA_COLUMNS)
            .in("id", mediaIds)
            .eq("visibility", "public_published")
        : Promise.resolve({ data: [] as AnyRow[] }),
    ]);

    const propAmRows = (propAmRes.data ?? []) as unknown as AnyRow[];
    const amIds = Array.from(new Set(propAmRows.map((a) => String(a.amenity_id))));
    const { data: amData } =
      amIds.length > 0
        ? await supabase
            .from("amenities")
            .select("id,slug,name,category,icon_key,scope")
            .in("id", amIds)
            .eq("is_archived", false)
        : { data: [] as AnyRow[] };

    const amenitiesById = new Map<string, AnyRow>(
      ((amData ?? []) as unknown as AnyRow[]).map((a) => [String(a.id), a])
    );
    const mediaById = new Map<string, AnyRow>(
      ((mediaRes.data ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
    );
    const contacts: PublicContactItem[] = (
      (contactsRes.data ?? []) as unknown as AnyRow[]
    ).map((c) => ({
      id: String(c.id),
      contactType: c.contact_type as PublicContactItem["contactType"],
      label: String(c.label),
      value: String(c.value),
      isPrimary: Boolean(c.is_primary),
    }));

    return mapPropertyRow(
      p,
      mediaById,
      contacts,
      [],
      mapAmenityJoin(propAmRows, amenitiesById)
    );
  }
);

/**
 * Fetches the primary published property detail bundle (for `/`, `/rooms`, `/about`, `/contact`).
 */
export const getPrimaryPublishedProperty = cache(async function getPrimaryPublishedProperty(): Promise<PublicPropertyDetail | null> {
  if (!isSupabaseConfigured()) {
    return buildStaticPropertyDetail();
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("properties")
    .select("slug")
    .eq("status", "published")
    .order("is_primary", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;
  return getPublishedPropertyBySlug(String((data as unknown as AnyRow).slug));
});

/**
 * Fetches strictly scoped published room detail for `/properties/[propertySlug]/rooms/[roomSlug]`.
 * Guarantees the room belongs to the requested published property.
 */
export const getPublishedRoomBySlug = cache(async function getPublishedRoomBySlug(
  propertySlug: string,
  roomSlug: string
): Promise<PublicRoomDetail | null> {
  const detail = await getPublishedPropertyBySlug(propertySlug);
  if (!detail) return null;

  const normalizedRoom = roomSlug.trim().toLowerCase();
  const room = detail.rooms.find((r) => r.slug === normalizedRoom);
  if (!room) return null;

  const siblingRooms = detail.rooms.filter((r) => r.id !== room.id);

  if (!isSupabaseConfigured()) {
    return {
      property: detail,
      room,
      gallery: room.heroImage ? [room.heroImage] : [],
      siblingRooms,
      propertyPolicies: detail.policies,
      seo: null,
    };
  }

  const supabase = createSupabasePublicClient();

  const [refsRes, seoRes] = await Promise.all([
    supabase
      .from("gallery_items")
      .select("media_asset_id,caption,sort_order")
      .eq("property_id", detail.id)
      .eq("room_category_id", room.id)
      .eq("status", "published")
      .order("sort_order", { ascending: true }),
    supabase
      .from("seo_metadata")
      .select(PUBLIC_SEO_COLUMNS)
      .eq("entity_type", "room_category")
      .eq("entity_id", room.id)
      .eq("locale", "en")
      .eq("status", "published")
      .maybeSingle(),
  ]);

  const mediaIds = new Set<string>();
  const refEntries: Array<{ mediaId: string; caption: string | null }> = [];
  if (room.heroImage?.id) {
    mediaIds.add(room.heroImage.id);
    refEntries.push({ mediaId: room.heroImage.id, caption: room.heroImage.caption ?? null });
  }
  for (const row of (refsRes.data ?? []) as unknown as AnyRow[]) {
    const mid = String(row.media_asset_id);
    const rowCaption =
      typeof row.caption === "string" && row.caption.trim()
        ? row.caption.trim()
        : null;
    if (!mediaIds.has(mid)) {
      mediaIds.add(mid);
      refEntries.push({ mediaId: mid, caption: rowCaption });
    } else if (rowCaption) {
      // Preserve a gallery-item caption if the featured hero media row lacked one
      const existing = refEntries.find((e) => e.mediaId === mid);
      if (existing && !existing.caption) {
        existing.caption = rowCaption;
      }
    }
  }
  const seoRow = (seoRes.data ?? null) as unknown as AnyRow | null;
  if (seoRow?.og_media_id) mediaIds.add(String(seoRow.og_media_id));

  const { data: mediaData } =
    mediaIds.size > 0
      ? await supabase
          .from("media_assets")
          .select(PUBLIC_MEDIA_COLUMNS)
          .in("id", Array.from(mediaIds))
          .eq("visibility", "public_published")
      : { data: [] as AnyRow[] };

  const mediaById = new Map<string, AnyRow>(
    ((mediaData ?? []) as unknown as AnyRow[]).map((m) => [String(m.id), m])
  );

  const gallery: PublicMediaItem[] = [];
  const seenUrls = new Set<string>();
  for (const entry of refEntries) {
    const item = toMediaItem(mediaById.get(entry.mediaId));
    if (!item) continue;
    const normalizedUrl = item.url.trim();
    if (!normalizedUrl || seenUrls.has(normalizedUrl)) continue;
    seenUrls.add(normalizedUrl);
    gallery.push({
      ...item,
      caption: entry.caption ?? item.caption ?? null,
    });
  }

  // Fallback to matching gallery items by property if none explicitly tagged to room_category_id
  if (gallery.length === 0 && room.heroImage) {
    gallery.push(room.heroImage);
  }

  const seoOg = seoRow?.og_media_id
    ? toMediaItem(mediaById.get(String(seoRow.og_media_id)))
    : room.heroImage;

  const seo: PublicSeoItem | null = seoRow
    ? {
        title: (seoRow.published_title as string | null) ?? null,
        description: (seoRow.published_description as string | null) ?? null,
        canonicalPath: (seoRow.canonical_path as string | null) ?? null,
        ogImageUrl: seoOg?.url ?? null,
        ogImageAlt: seoOg?.alt ?? room.name,
        noindex: Boolean(seoRow.noindex),
      }
    : null;

  return {
    property: detail,
    room,
    gallery,
    siblingRooms,
    propertyPolicies: detail.policies,
    seo,
  };
});

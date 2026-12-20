import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSmoobuConfigured, isSupabaseConfigured } from "@/lib/env";
import { canAccessProperty } from "@/lib/auth/roles";
import type { AdminSession } from "@/types/auth";
import type {
  BookingMode,
  PublicationStatus,
} from "@/types/database";
import type {
  PublicAmenityItem,
  PublicContactItem,
  PublicExperienceItem,
  PublicGalleryItem,
  PublicMediaItem,
  PublicPolicyItem,
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicRoomDetail,
  PublicRoomSummary,
} from "@/types/domain";
import type {
  AdminActivityLogItem,
  AdminBookableUnitListItem,
  AdminCatalogAmenity,
  AdminCatalogExperience,
  AdminDashboardData,
  AdminGalleryCategory,
  AdminMediaAssetItem,
  AdminPropertyEditorData,
  AdminPropertyListItem,
  AdminRoomEditorData,
  AdminRoomListItem,
} from "./types";
import {
  attachSignedPreviewUrls,
  type RawMediaRow,
} from "./media-service";
import type { PropertyDraftInput, RoomDraftInput } from "./validation";

const MEDIA_SELECT =
  "id, property_id, room_category_id, source_type, visibility, storage_bucket, storage_path, public_url, mime_type, size_bytes, width, height, alt_text, caption, focal_point, created_at, updated_at";

export async function listCatalogAmenities(): Promise<AdminCatalogAmenity[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("amenities")
    .select("id, slug, name, category, icon_key, scope")
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    iconKey: row.icon_key,
    scope: row.scope as AdminCatalogAmenity["scope"],
  }));
}

export async function listCatalogExperiences(): Promise<AdminCatalogExperience[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("experiences")
    .select("id, slug, title, category, distance_label, status")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    distanceLabel: row.distance_label,
    status: row.status as PublicationStatus,
  }));
}

export async function listGalleryCategories(): Promise<AdminGalleryCategory[]> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase
    .from("gallery_categories")
    .select("id, slug, name, sort_order")
    .order("sort_order", { ascending: true });

  return (data ?? []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    sortOrder: row.sort_order ?? 0,
  }));
}

export async function listAdminProperties(
  session: AdminSession
): Promise<AdminPropertyListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [propsRes, roomsRes, unitsRes, draftsRes] = await Promise.all([
    supabase
      .from("properties")
      .select(
        "id, slug, name, island, city, region, status, is_primary, booking_mode, hero_media_id, published_at, updated_at"
      )
      .order("is_primary", { ascending: false })
      .order("updated_at", { ascending: false }),
    supabase.from("room_categories").select("id, property_id, status"),
    supabase.from("bookable_units").select("id, property_id, is_active"),
    supabase
      .from("property_drafts")
      .select("property_id, has_unpublished_changes"),
  ]);

  const props = (propsRes.data ?? []).filter((p) =>
    canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      p.id,
      session.profile.isActive
    )
  );

  const heroIds = Array.from(
    new Set(props.map((p) => p.hero_media_id).filter(Boolean) as string[])
  );
  const mediaMap = new Map<string, AdminMediaAssetItem>();
  if (heroIds.length > 0) {
    const { data: mediaRows } = await supabase
      .from("media_assets")
      .select(MEDIA_SELECT)
      .in("id", heroIds);
    const resolved = await attachSignedPreviewUrls(
      supabase,
      (mediaRows ?? []) as RawMediaRow[]
    );
    for (const m of resolved) mediaMap.set(m.id, m);
  }

  const roomCountByProp = new Map<string, number>();
  for (const r of roomsRes.data ?? []) {
    roomCountByProp.set(
      r.property_id,
      (roomCountByProp.get(r.property_id) ?? 0) + 1
    );
  }

  const unitCountByProp = new Map<string, number>();
  for (const u of unitsRes.data ?? []) {
    unitCountByProp.set(
      u.property_id,
      (unitCountByProp.get(u.property_id) ?? 0) + 1
    );
  }

  const draftFlagByProp = new Map<string, boolean>();
  for (const d of draftsRes.data ?? []) {
    draftFlagByProp.set(d.property_id, Boolean(d.has_unpublished_changes));
  }

  return props.map((p) => {
    const hero = p.hero_media_id ? mediaMap.get(p.hero_media_id) : undefined;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      island: p.island ?? null,
      city: p.city ?? null,
      region: p.region ?? null,
      status: p.status as PublicationStatus,
      isPrimary: Boolean(p.is_primary),
      bookingMode: p.booking_mode as BookingMode,
      roomCount: roomCountByProp.get(p.id) ?? 0,
      unitCount: unitCountByProp.get(p.id) ?? 0,
      coverUrl: hero?.previewUrl ?? null,
      coverAlt: hero?.altText || p.name,
      hasUnpublishedChanges: draftFlagByProp.get(p.id) ?? false,
      publishedAt: p.published_at,
      updatedAt: p.updated_at,
    };
  });
}

export async function listAdminRoomCategories(
  session: AdminSession,
  propertyIdFilter?: string
): Promise<AdminRoomListItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("room_categories")
    .select(
      "id, property_id, slug, name, category_label, status, max_guests, bed_configuration, hero_media_id, sort_order, published_at, updated_at"
    )
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false });

  if (propertyIdFilter) {
    query = query.eq("property_id", propertyIdFilter);
  }

  const [roomsRes, propsRes, unitsRes, draftsRes] = await Promise.all([
    query,
    supabase.from("properties").select("id, name, slug"),
    supabase.from("bookable_units").select("id, room_category_id"),
    supabase
      .from("room_category_drafts")
      .select("room_category_id, has_unpublished_changes"),
  ]);

  const propsById = new Map<string, { name: string; slug: string }>();
  for (const p of propsRes.data ?? []) {
    propsById.set(p.id, { name: p.name, slug: p.slug });
  }

  const rooms = (roomsRes.data ?? []).filter((r) =>
    canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      r.property_id,
      session.profile.isActive
    )
  );

  const heroIds = Array.from(
    new Set(rooms.map((r) => r.hero_media_id).filter(Boolean) as string[])
  );
  const mediaMap = new Map<string, AdminMediaAssetItem>();
  if (heroIds.length > 0) {
    const { data: mediaRows } = await supabase
      .from("media_assets")
      .select(MEDIA_SELECT)
      .in("id", heroIds);
    const resolved = await attachSignedPreviewUrls(
      supabase,
      (mediaRows ?? []) as RawMediaRow[]
    );
    for (const m of resolved) mediaMap.set(m.id, m);
  }

  const unitCountByRoom = new Map<string, number>();
  for (const u of unitsRes.data ?? []) {
    unitCountByRoom.set(
      u.room_category_id,
      (unitCountByRoom.get(u.room_category_id) ?? 0) + 1
    );
  }

  const draftFlagByRoom = new Map<string, boolean>();
  for (const d of draftsRes.data ?? []) {
    draftFlagByRoom.set(d.room_category_id, Boolean(d.has_unpublished_changes));
  }

  return rooms.map((r) => {
    const prop = propsById.get(r.property_id);
    const hero = r.hero_media_id ? mediaMap.get(r.hero_media_id) : undefined;
    return {
      id: r.id,
      propertyId: r.property_id,
      propertyName: prop?.name ?? "Unknown Property",
      propertySlug: prop?.slug ?? "",
      slug: r.slug,
      name: r.name,
      categoryLabel: r.category_label ?? null,
      status: r.status as PublicationStatus,
      maxGuests: r.max_guests,
      bedConfiguration: r.bed_configuration,
      unitCount: unitCountByRoom.get(r.id) ?? 0,
      coverUrl: hero?.previewUrl ?? null,
      coverAlt: hero?.altText || r.name,
      hasUnpublishedChanges: draftFlagByRoom.get(r.id) ?? false,
      sortOrder: r.sort_order ?? 0,
      publishedAt: r.published_at,
      updatedAt: r.updated_at,
    };
  });
}

export async function listAdminBookableUnits(
  session: AdminSession,
  filters?: { propertyId?: string; roomCategoryId?: string }
): Promise<AdminBookableUnitListItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("bookable_units")
    .select(
      "id, property_id, room_category_id, unit_code, unit_name, internal_notes, is_active, archived_at, updated_at"
    )
    .order("unit_code", { ascending: true });

  if (filters?.propertyId) query = query.eq("property_id", filters.propertyId);
  if (filters?.roomCategoryId)
    query = query.eq("room_category_id", filters.roomCategoryId);

  const [unitsRes, propsRes, roomsRes, mappingsRes] = await Promise.all([
    query,
    supabase.from("properties").select("id, name"),
    supabase.from("room_categories").select("id, name"),
    supabase
      .from("external_accommodation_mappings")
      .select("bookable_unit_id"),
  ]);

  const propsById = new Map<string, string>();
  for (const p of propsRes.data ?? []) propsById.set(p.id, p.name);

  const roomsById = new Map<string, string>();
  for (const r of roomsRes.data ?? []) roomsById.set(r.id, r.name);

  const mappedUnitIds = new Set<string>();
  for (const m of mappingsRes.data ?? []) {
    if (m.bookable_unit_id) mappedUnitIds.add(m.bookable_unit_id);
  }

  return (unitsRes.data ?? [])
    .filter((u) =>
      canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        u.property_id,
        session.profile.isActive
      )
    )
    .map((u) => ({
      id: u.id,
      propertyId: u.property_id,
      propertyName: propsById.get(u.property_id) ?? "Unknown Property",
      roomCategoryId: u.room_category_id,
      roomCategoryName: roomsById.get(u.room_category_id) ?? "Unknown Room",
      unitCode: u.unit_code,
      unitName: u.unit_name,
      internalNotes: u.internal_notes ?? null,
      isActive: Boolean(u.is_active),
      archivedAt: u.archived_at,
      externalMappingStatus: mappedUnitIds.has(u.id) ? "mapped" : "unmapped",
      updatedAt: u.updated_at,
    }));
}

export async function getAdminBookableUnitById(
  session: AdminSession,
  unitId: string
): Promise<AdminBookableUnitListItem | null> {
  const supabase = await createSupabaseServerClient();
  const [unitRes, mapRes] = await Promise.all([
    supabase
      .from("bookable_units")
      .select(
        "id, property_id, room_category_id, unit_code, unit_name, internal_notes, is_active, archived_at, updated_at"
      )
      .eq("id", unitId)
      .maybeSingle(),
    supabase
      .from("external_accommodation_mappings")
      .select("id")
      .eq("bookable_unit_id", unitId)
      .limit(1),
  ]);

  const u = unitRes.data;
  if (!u) return null;
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      u.property_id,
      session.profile.isActive
    )
  ) {
    return null;
  }

  const [propRes, roomRes] = await Promise.all([
    supabase.from("properties").select("id, name").eq("id", u.property_id).maybeSingle(),
    supabase
      .from("room_categories")
      .select("id, name")
      .eq("id", u.room_category_id)
      .maybeSingle(),
  ]);

  return {
    id: u.id,
    propertyId: u.property_id,
    propertyName: propRes.data?.name ?? "Unknown Property",
    roomCategoryId: u.room_category_id,
    roomCategoryName: roomRes.data?.name ?? "Unknown Room",
    unitCode: u.unit_code,
    unitName: u.unit_name,
    internalNotes: u.internal_notes ?? null,
    isActive: Boolean(u.is_active),
    archivedAt: u.archived_at,
    externalMappingStatus: (mapRes.data?.length ?? 0) > 0 ? "mapped" : "unmapped",
    updatedAt: u.updated_at,
  };
}

export async function listAdminMediaAssets(
  session: AdminSession,
  filters?: {
    propertyId?: string;
    roomCategoryId?: string;
    visibility?: string;
  }
): Promise<AdminMediaAssetItem[]> {
  const supabase = await createSupabaseServerClient();

  let query = supabase
    .from("media_assets")
    .select(MEDIA_SELECT)
    .neq("visibility", "admin_export")
    .order("created_at", { ascending: false });

  if (filters?.propertyId) query = query.eq("property_id", filters.propertyId);
  if (filters?.roomCategoryId)
    query = query.eq("room_category_id", filters.roomCategoryId);
  if (
    filters?.visibility === "private_draft" ||
    filters?.visibility === "public_published"
  ) {
    query = query.eq("visibility", filters.visibility);
  }

  const [mediaRes, propsRes, roomsRes, refsRes] = await Promise.all([
    query,
    supabase.from("properties").select("id, name"),
    supabase.from("room_categories").select("id, name"),
    supabase.from("media_references").select("media_asset_id"),
  ]);

  const propertyNames = new Map<string, string>();
  for (const p of propsRes.data ?? []) propertyNames.set(p.id, p.name);

  const roomNames = new Map<string, string>();
  for (const r of roomsRes.data ?? []) roomNames.set(r.id, r.name);

  const usageCounts = new Map<string, number>();
  for (const ref of refsRes.data ?? []) {
    usageCounts.set(
      ref.media_asset_id,
      (usageCounts.get(ref.media_asset_id) ?? 0) + 1
    );
  }

  const filteredRows = ((mediaRes.data ?? []) as RawMediaRow[]).filter((m) => {
    if (!m.property_id) return session.profile.role === "super_admin" || m.visibility === "public_published";
    return canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      m.property_id,
      session.profile.isActive
    );
  });

  return attachSignedPreviewUrls(supabase, filteredRows, {
    propertyNames,
    roomNames,
    usageCounts,
  });
}

export async function getAdminDashboardData(
  session: AdminSession
): Promise<AdminDashboardData> {
  const supabase = await createSupabaseServerClient();
  const skipUnits = session.profile.role === "content_editor";

  const [
    propsRes,
    roomsRes,
    unitsRes,
    propDraftsRes,
    roomDraftsRes,
    mediaRes,
    logsRes,
  ] = await Promise.all([
    supabase
      .from("properties")
      .select(
        "id, slug, name, island, city, region, status, is_primary, booking_mode, hero_media_id, published_at, updated_at"
      )
      .order("updated_at", { ascending: false }),
    supabase
      .from("room_categories")
      .select(
        "id, property_id, slug, name, category_label, status, max_guests, bed_configuration, hero_media_id, sort_order, published_at, updated_at"
      )
      .order("updated_at", { ascending: false }),
    skipUnits
      ? Promise.resolve({
          data: [] as Array<{
            id: string;
            property_id: string;
            room_category_id: string;
            is_active: boolean | null;
          }>,
        })
      : supabase
          .from("bookable_units")
          .select("id, property_id, room_category_id, is_active"),
    supabase
      .from("property_drafts")
      .select("property_id, has_unpublished_changes"),
    supabase
      .from("room_category_drafts")
      .select("room_category_id, has_unpublished_changes"),
    supabase
      .from("media_assets")
      .select("id", { count: "exact", head: true })
      .neq("visibility", "admin_export"),
    supabase
      .from("activity_logs")
      .select(
        "id, actor_id, action, entity_type, entity_id, property_id, metadata, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const accessibleProps = (propsRes.data ?? []).filter((p) =>
    canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      p.id,
      session.profile.isActive
    )
  );
  const propById = new Map(accessibleProps.map((p) => [p.id, p]));

  const accessibleRooms = (roomsRes.data ?? []).filter((r) =>
    canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      r.property_id,
      session.profile.isActive
    )
  );

  const accessibleUnits = (unitsRes.data ?? []).filter((u) =>
    canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      u.property_id,
      session.profile.isActive
    )
  );

  const roomCountByProp = new Map<string, number>();
  for (const r of roomsRes.data ?? []) {
    roomCountByProp.set(
      r.property_id,
      (roomCountByProp.get(r.property_id) ?? 0) + 1
    );
  }

  const unitCountByProp = new Map<string, number>();
  const unitCountByRoom = new Map<string, number>();
  for (const u of unitsRes.data ?? []) {
    unitCountByProp.set(
      u.property_id,
      (unitCountByProp.get(u.property_id) ?? 0) + 1
    );
    unitCountByRoom.set(
      u.room_category_id,
      (unitCountByRoom.get(u.room_category_id) ?? 0) + 1
    );
  }

  const draftFlagByProp = new Map<string, boolean>();
  for (const d of propDraftsRes.data ?? []) {
    draftFlagByProp.set(d.property_id, Boolean(d.has_unpublished_changes));
  }

  const draftFlagByRoom = new Map<string, boolean>();
  for (const d of roomDraftsRes.data ?? []) {
    draftFlagByRoom.set(d.room_category_id, Boolean(d.has_unpublished_changes));
  }

  const topProps = accessibleProps.slice(0, 5);
  const topRooms = accessibleRooms.slice(0, 5);

  const heroIds = Array.from(
    new Set(
      [
        ...topProps.map((p) => p.hero_media_id),
        ...topRooms.map((r) => r.hero_media_id),
      ].filter(Boolean) as string[]
    )
  );

  const mediaMap = new Map<string, AdminMediaAssetItem>();
  if (heroIds.length > 0) {
    const { data: mediaRows } = await supabase
      .from("media_assets")
      .select(MEDIA_SELECT)
      .in("id", heroIds);
    const resolved = await attachSignedPreviewUrls(
      supabase,
      (mediaRows ?? []) as RawMediaRow[]
    );
    for (const m of resolved) mediaMap.set(m.id, m);
  }

  const recentProperties: AdminPropertyListItem[] = topProps.map((p) => {
    const hero = p.hero_media_id ? mediaMap.get(p.hero_media_id) : undefined;
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      island: p.island ?? null,
      city: p.city ?? null,
      region: p.region ?? null,
      status: p.status as PublicationStatus,
      isPrimary: Boolean(p.is_primary),
      bookingMode: p.booking_mode as BookingMode,
      roomCount: roomCountByProp.get(p.id) ?? 0,
      unitCount: unitCountByProp.get(p.id) ?? 0,
      coverUrl: hero?.previewUrl ?? null,
      coverAlt: hero?.altText || p.name,
      hasUnpublishedChanges: draftFlagByProp.get(p.id) ?? false,
      publishedAt: p.published_at,
      updatedAt: p.updated_at,
    };
  });

  const recentRooms: AdminRoomListItem[] = topRooms.map((r) => {
    const prop = propById.get(r.property_id);
    const hero = r.hero_media_id ? mediaMap.get(r.hero_media_id) : undefined;
    return {
      id: r.id,
      propertyId: r.property_id,
      propertyName: prop?.name ?? "Unknown Property",
      propertySlug: prop?.slug ?? "",
      slug: r.slug,
      name: r.name,
      categoryLabel: r.category_label ?? null,
      status: r.status as PublicationStatus,
      maxGuests: r.max_guests,
      bedConfiguration: r.bed_configuration,
      unitCount: unitCountByRoom.get(r.id) ?? 0,
      coverUrl: hero?.previewUrl ?? null,
      coverAlt: hero?.altText || r.name,
      hasUnpublishedChanges: draftFlagByRoom.get(r.id) ?? false,
      sortOrder: r.sort_order ?? 0,
      publishedAt: r.published_at,
      updatedAt: r.updated_at,
    };
  });

  const publishedPropertiesCount = accessibleProps.filter(
    (p) => p.status === "published"
  ).length;
  const draftPropertiesCount = accessibleProps.filter(
    (p) => p.status === "draft"
  ).length;
  const archivedPropertiesCount = accessibleProps.filter(
    (p) => p.status === "archived"
  ).length;

  const recentActivity: AdminActivityLogItem[] = (logsRes.data ?? []).map(
    (row) => ({
      id: row.id,
      actorId: row.actor_id,
      action: row.action,
      entityType: row.entity_type,
      entityId: row.entity_id,
      propertyId: row.property_id,
      metadata: (row.metadata as Record<string, unknown>) ?? {},
      createdAt: row.created_at,
    })
  );

  return {
    accessiblePropertiesCount: accessibleProps.length,
    publishedPropertiesCount,
    draftPropertiesCount,
    archivedPropertiesCount,
    roomCategoriesCount: accessibleRooms.length,
    bookableUnitsCount: accessibleUnits.length,
    mediaAssetsCount: mediaRes.count ?? 0,
    recentProperties,
    recentRooms,
    recentActivity,
    supabaseReady: isSupabaseConfigured(),
    smoobuReady: isSmoobuConfigured(),
  };
}

export async function getAdminPropertyEditorData(
  session: AdminSession,
  propertyId: string
): Promise<AdminPropertyEditorData | null> {
  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      propertyId,
      session.profile.isActive
    )
  ) {
    return null;
  }

  const supabase = await createSupabaseServerClient();

  const [
    propRes,
    draftRes,
    contactsRes,
    policiesRes,
    propAmRes,
    propExpRes,
    galleryRes,
    seoRes,
    rooms,
    mediaLibrary,
    amenities,
    experiences,
    galleryCategories,
    unitCountRes,
  ] = await Promise.all([
    supabase
      .from("properties")
      .select("*")
      .eq("id", propertyId)
      .maybeSingle(),
    supabase
      .from("property_drafts")
      .select("draft_payload, has_unpublished_changes, revision_version")
      .eq("property_id", propertyId)
      .maybeSingle(),
    supabase
      .from("property_contacts")
      .select("contact_type, label, value, is_public, is_primary, sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_policies")
      .select("category_key, title, description, icon_key, sort_order, status")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_amenities")
      .select("amenity_id, sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("property_experiences")
      .select("experience_id, sort_order")
      .eq("property_id", propertyId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("gallery_items")
      .select(
        "media_asset_id, gallery_category_id, caption, is_featured, sort_order"
      )
      .eq("property_id", propertyId)
      .is("room_category_id", null)
      .order("sort_order", { ascending: true }),
    supabase
      .from("seo_metadata")
      .select(
        "draft_title, draft_description, published_title, published_description, canonical_path, og_media_id, noindex"
      )
      .eq("entity_type", "property")
      .eq("entity_id", propertyId)
      .eq("locale", "en")
      .maybeSingle(),
    listAdminRoomCategories(session, propertyId),
    listAdminMediaAssets(session),
    listCatalogAmenities(),
    listCatalogExperiences(),
    listGalleryCategories(),
    supabase
      .from("bookable_units")
      .select("id", { count: "exact", head: true })
      .eq("property_id", propertyId),
  ]);

  const p = propRes.data;
  if (!p) return null;

  const mediaAltById = new Map<string, string>();
  for (const m of mediaLibrary) mediaAltById.set(m.id, m.altText);

  const liveDraft: PropertyDraftInput = {
    name: p.name,
    legalName: p.legal_name ?? null,
    licenceNumber: p.licence_number ?? null,
    propertyClassification: p.property_classification ?? null,
    slug: p.slug,
    isPrimary: Boolean(p.is_primary),
    timezone: p.timezone ?? "Pacific/Tahiti",
    currency: (p.currency ?? "XPF").toUpperCase(),
    defaultLocale: p.default_locale === "fr" ? "fr" : "en",
    languages:
      Array.isArray(p.languages) && p.languages.length > 0
        ? p.languages.filter((l: unknown): l is "en" | "fr" => l === "en" || l === "fr")
        : ["en", "fr"],
    shortDescription: p.short_description ?? null,
    fullDescription: p.full_description ?? null,
    addressLine: p.address_line ?? null,
    island: p.island ?? null,
    city: p.city ?? null,
    region: p.region ?? null,
    postalCode: p.postal_code ?? null,
    countryCode: (p.country_code ?? "PF").toUpperCase(),
    latitude: typeof p.latitude === "number" ? p.latitude : null,
    longitude: typeof p.longitude === "number" ? p.longitude : null,
    googleMapsUrl: p.google_maps_url ?? null,
    googleMapsEmbedUrl: p.google_maps_embed_url ?? null,
    checkInPolicy: p.check_in_policy ?? null,
    checkOutPolicy: p.check_out_policy ?? null,
    heroMediaId: p.hero_media_id ?? null,
    ogMediaId: p.og_media_id ?? null,
    contacts: (contactsRes.data ?? []).map((c) => ({
      contactType: c.contact_type as PropertyDraftInput["contacts"][number]["contactType"],
      label: c.label,
      value: c.value,
      isPublic: Boolean(c.is_public),
      isPrimary: Boolean(c.is_primary),
      sortOrder: c.sort_order ?? 0,
    })),
    policies: (policiesRes.data ?? []).map((pol) => ({
      categoryKey: (
        ["check_in", "check_out", "smoking", "pets", "guests", "house_rules", "other"].includes(
          pol.category_key
        )
          ? pol.category_key
          : "house_rules"
      ) as PropertyDraftInput["policies"][number]["categoryKey"],
      title: pol.title,
      description: pol.description,
      iconKey: pol.icon_key ?? null,
      sortOrder: pol.sort_order ?? 0,
      status: pol.status === "archived" ? "archived" : "published",
    })),
    amenityIds: (propAmRes.data ?? []).map((a) => a.amenity_id),
    experienceIds: (propExpRes.data ?? []).map((e) => e.experience_id),
    gallery: (galleryRes.data ?? []).map((g) => ({
      mediaAssetId: g.media_asset_id,
      galleryCategoryId: g.gallery_category_id ?? null,
      caption: g.caption ?? null,
      altText: mediaAltById.get(g.media_asset_id) ?? "",
      isFeatured: Boolean(g.is_featured),
      sortOrder: g.sort_order ?? 0,
    })),
    seo: {
      title: seoRes.data?.draft_title ?? seoRes.data?.published_title ?? null,
      description:
        seoRes.data?.draft_description ??
        seoRes.data?.published_description ??
        null,
      canonicalPath: seoRes.data?.canonical_path ?? null,
      ogMediaId: seoRes.data?.og_media_id ?? p.og_media_id ?? null,
      noindex: Boolean(seoRes.data?.noindex),
    },
  };

  const hasDraftRow = Boolean(draftRes.data?.has_unpublished_changes);
  const storedPayload = (draftRes.data?.draft_payload ?? null) as
    | Partial<PropertyDraftInput>
    | null;

  const mergedDraft: PropertyDraftInput =
    hasDraftRow && storedPayload
      ? {
          ...liveDraft,
          ...storedPayload,
          seo: {
            ...liveDraft.seo,
            ...(storedPayload.seo ?? {}),
          },
        }
      : liveDraft;

  return {
    id: p.id,
    status: p.status as PublicationStatus,
    isPrimary: Boolean(p.is_primary),
    bookingMode: p.booking_mode as BookingMode,
    smoobuBookingUrl: p.smoobu_booking_url ?? null,
    hasSmoobuAccount: Boolean(p.smoobu_account_id),
    publishedAt: p.published_at,
    archivedAt: p.archived_at,
    updatedAt: p.updated_at,
    hasUnpublishedChanges: hasDraftRow,
    revisionVersion: draftRes.data?.revision_version ?? 1,
    liveSlug: p.slug,
    draft: mergedDraft,
    rooms,
    mediaLibrary,
    amenities,
    experiences,
    galleryCategories,
    unitCount: unitCountRes.count ?? 0,
  };
}

export async function getAdminRoomEditorData(
  session: AdminSession,
  roomCategoryId: string
): Promise<AdminRoomEditorData | null> {
  const supabase = await createSupabaseServerClient();

  const { data: rc } = await supabase
    .from("room_categories")
    .select("*")
    .eq("id", roomCategoryId)
    .maybeSingle();

  if (!rc) return null;

  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      rc.property_id,
      session.profile.isActive
    )
  ) {
    return null;
  }

  const [
    propRes,
    draftRes,
    amJoinRes,
    galleryRes,
    seoRes,
    units,
    mediaLibrary,
    amenities,
    galleryCategories,
  ] = await Promise.all([
    supabase
      .from("properties")
      .select("id, name, slug, status")
      .eq("id", rc.property_id)
      .maybeSingle(),
    supabase
      .from("room_category_drafts")
      .select("draft_payload, has_unpublished_changes, revision_version")
      .eq("room_category_id", roomCategoryId)
      .maybeSingle(),
    supabase
      .from("room_category_amenities")
      .select("amenity_id, sort_order")
      .eq("room_category_id", roomCategoryId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("gallery_items")
      .select(
        "media_asset_id, gallery_category_id, caption, is_featured, sort_order"
      )
      .eq("room_category_id", roomCategoryId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("seo_metadata")
      .select(
        "draft_title, draft_description, published_title, published_description, canonical_path, og_media_id, noindex"
      )
      .eq("entity_type", "room_category")
      .eq("entity_id", roomCategoryId)
      .eq("locale", "en")
      .maybeSingle(),
    session.profile.role === "content_editor"
      ? Promise.resolve([] as AdminBookableUnitListItem[])
      : listAdminBookableUnits(session, { roomCategoryId }),
    listAdminMediaAssets(session),
    listCatalogAmenities(),
    listGalleryCategories(),
  ]);

  if (!propRes.data) return null;

  const mediaAltById = new Map<string, string>();
  for (const m of mediaLibrary) mediaAltById.set(m.id, m.altText);

  const liveDraft: RoomDraftInput = {
    propertyId: rc.property_id,
    name: rc.name,
    slug: rc.slug,
    categoryLabel: rc.category_label ?? null,
    shortDescription: rc.short_description ?? null,
    fullDescription: rc.full_description ?? null,
    maxGuests: rc.max_guests,
    maxAdults: rc.max_adults ?? null,
    maxChildren: rc.max_children ?? null,
    bedroomCount: rc.bedroom_count ?? null,
    bathroomCount:
      rc.bathroom_count !== null && rc.bathroom_count !== undefined
        ? Number(rc.bathroom_count)
        : null,
    bedConfiguration: rc.bed_configuration ?? null,
    sizeSqm:
      rc.size_sqm !== null && rc.size_sqm !== undefined
        ? Number(rc.size_sqm)
        : null,
    sortOrder: rc.sort_order ?? 0,
    heroMediaId: rc.hero_media_id ?? null,
    amenityIds: (amJoinRes.data ?? []).map((a) => a.amenity_id),
    gallery: (galleryRes.data ?? []).map((g) => ({
      mediaAssetId: g.media_asset_id,
      galleryCategoryId: g.gallery_category_id ?? null,
      caption: g.caption ?? null,
      altText: mediaAltById.get(g.media_asset_id) ?? "",
      isFeatured: Boolean(g.is_featured),
      sortOrder: g.sort_order ?? 0,
    })),
    seo: {
      title: seoRes.data?.draft_title ?? seoRes.data?.published_title ?? null,
      description:
        seoRes.data?.draft_description ??
        seoRes.data?.published_description ??
        null,
      canonicalPath: seoRes.data?.canonical_path ?? null,
      ogMediaId: seoRes.data?.og_media_id ?? rc.hero_media_id ?? null,
      noindex: Boolean(seoRes.data?.noindex),
    },
  };

  const hasDraftRow = Boolean(draftRes.data?.has_unpublished_changes);
  const storedPayload = (draftRes.data?.draft_payload ?? null) as
    | Partial<RoomDraftInput>
    | null;

  const mergedDraft: RoomDraftInput =
    hasDraftRow && storedPayload
      ? {
          ...liveDraft,
          ...storedPayload,
          propertyId: rc.property_id,
          seo: {
            ...liveDraft.seo,
            ...(storedPayload.seo ?? {}),
          },
        }
      : liveDraft;

  return {
    id: rc.id,
    propertyId: rc.property_id,
    propertyName: propRes.data.name,
    propertySlug: propRes.data.slug,
    propertyStatus: propRes.data.status as PublicationStatus,
    status: rc.status as PublicationStatus,
    publishedAt: rc.published_at,
    archivedAt: rc.archived_at,
    updatedAt: rc.updated_at,
    hasUnpublishedChanges: hasDraftRow,
    revisionVersion: draftRes.data?.revision_version ?? 1,
    liveSlug: rc.slug,
    draft: mergedDraft,
    units,
    mediaLibrary,
    amenities,
    galleryCategories,
  };
}

/**
 * Builds an authenticated draft preview model reusing `PublicPropertyDetail`.
 * Uses signed URLs for private draft photos so they never leak publicly.
 */
export async function getAdminPropertyPreviewData(
  session: AdminSession,
  propertyId: string
): Promise<{
  detail: PublicPropertyDetail;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
} | null> {
  const editor = await getAdminPropertyEditorData(session, propertyId);
  if (!editor) return null;

  const mediaById = new Map(editor.mediaLibrary.map((m) => [m.id, m]));
  const amenityById = new Map(editor.amenities.map((a) => [a.id, a]));
  const expById = new Map(editor.experiences.map((e) => [e.id, e]));

  const toPublicMedia = (id: string | null | undefined): PublicMediaItem | null => {
    if (!id) return null;
    const m = mediaById.get(id);
    if (!m || !m.previewUrl) return null;
    return {
      id: m.id,
      url: m.previewUrl,
      alt: m.altText || editor.draft.name,
      caption: m.caption,
      width: m.width,
      height: m.height,
    };
  };

  const contacts: PublicContactItem[] = editor.draft.contacts
    .filter((c) => c.isPublic)
    .map((c, idx) => ({
      id: `draft-contact-${idx}`,
      contactType: c.contactType,
      label: c.label,
      value: c.value,
      isPrimary: c.isPrimary,
    }));

  const phoneRow = contacts.find((c) => c.contactType === "phone");
  const waRow = contacts.find((c) => c.contactType === "whatsapp");
  const phoneDigits =
    (waRow?.value.replace(/\D/g, "") || phoneRow?.value.replace(/\D/g, "")) || null;

  const amenities: PublicAmenityItem[] = editor.draft.amenityIds
    .map((id, idx) => {
      const a = amenityById.get(id);
      if (!a) return null;
      return { ...a, sortOrder: idx };
    })
    .filter(Boolean) as PublicAmenityItem[];

  const policies: PublicPolicyItem[] = editor.draft.policies
    .filter((p) => p.status !== "archived")
    .map((p, idx) => ({
      id: `draft-policy-${idx}`,
      categoryKey: p.categoryKey,
      title: p.title,
      description: p.description,
      iconKey: p.iconKey ?? null,
      sortOrder: p.sortOrder ?? idx,
    }));

  const gallery: PublicGalleryItem[] = editor.draft.gallery
    .map((g, idx) => {
      const m = mediaById.get(g.mediaAssetId);
      if (!m || !m.previewUrl) return null;
      return {
        id: `draft-gallery-${idx}`,
        propertyId: editor.id,
        propertySlug: editor.draft.slug,
        propertyName: editor.draft.name,
        roomCategoryId: null,
        categorySlug: null,
        categoryName: "Property",
        src: m.previewUrl,
        alt: g.altText || m.altText || editor.draft.name,
        caption: g.caption || m.caption || "",
        featured: g.isFeatured,
        sortOrder: g.sortOrder ?? idx,
      };
    })
    .filter(Boolean) as PublicGalleryItem[];

  const experiences: PublicExperienceItem[] = editor.draft.experienceIds
    .map((id, idx) => {
      const e = expById.get(id);
      if (!e) return null;
      return {
        id: e.id,
        slug: e.slug,
        title: e.title,
        category: e.category,
        description: null,
        distanceLabel: e.distanceLabel,
        travelTimeLabel: null,
        directionsUrl: null,
        image: null,
        sortOrder: idx,
      };
    })
    .filter(Boolean) as PublicExperienceItem[];

  const rooms: PublicRoomSummary[] = editor.rooms
    .filter((r) => r.status !== "archived")
    .map((r) => ({
      id: r.id,
      propertyId: editor.id,
      propertySlug: editor.draft.slug,
      slug: r.slug,
      name: r.name,
      maxGuests: r.maxGuests,
      maxAdults: null,
      maxChildren: null,
      bedConfiguration: r.bedConfiguration,
      categoryLabel: null,
      bedroomCount: null,
      bathroomCount: null,
      sizeSqm: null,
      shortDescription: null,
      fullDescription: null,
      bookingUrlOverride: null,
      verifiedSmoobuApartmentId: null,
      sortOrder: r.sortOrder,
      heroImage: r.coverUrl
        ? {
            id: r.id,
            url: r.coverUrl,
            alt: r.coverAlt,
            caption: null,
            width: null,
            height: null,
          }
        : null,
      amenities: [],
    }));

  const detail: PublicPropertyDetail = {
    id: editor.id,
    slug: editor.draft.slug,
    name: editor.draft.name,
    legalName: editor.draft.legalName ?? null,
    licenceNumber: editor.draft.licenceNumber ?? null,
    isPrimary: editor.draft.isPrimary,
    timezone: editor.draft.timezone,
    currency: editor.draft.currency,
    shortDescription: editor.draft.shortDescription ?? null,
    fullDescription: editor.draft.fullDescription ?? null,
    addressLine: editor.draft.addressLine ?? null,
    city: editor.draft.city ?? null,
    region: editor.draft.region ?? null,
    postalCode: editor.draft.postalCode ?? null,
    countryCode: editor.draft.countryCode,
    latitude: editor.draft.latitude ?? null,
    longitude: editor.draft.longitude ?? null,
    googleMapsUrl: editor.draft.googleMapsUrl ?? null,
    googleMapsEmbedUrl: editor.draft.googleMapsEmbedUrl ?? null,
    languages: editor.draft.languages,
    checkInPolicy: editor.draft.checkInPolicy ?? null,
    checkOutPolicy: editor.draft.checkOutPolicy ?? null,
    bookingMode: editor.bookingMode,
    smoobuBookingUrl: editor.smoobuBookingUrl,
    bookingCtaLabel: null,
    enquiryFallbackEnabled: true,
    heroImage: toPublicMedia(editor.draft.heroMediaId),
    ogImage: toPublicMedia(editor.draft.ogMediaId ?? editor.draft.heroMediaId),
    phone: phoneRow?.value ?? null,
    phoneDigits,
    whatsAppUrl:
      waRow?.value ?? (phoneDigits ? `https://wa.me/${phoneDigits}` : null),
    rooms,
    amenities,
    contacts,
    policies,
    gallery,
    experiences,
    reviews: [],
    faqs: [],
    seo: {
      title: editor.draft.seo.title ?? null,
      description: editor.draft.seo.description ?? null,
      canonicalPath: editor.draft.seo.canonicalPath ?? null,
      ogImageUrl: null,
      ogImageAlt: null,
      noindex: true,
    },
  };

  return {
    detail,
    status: editor.status,
    hasUnpublishedChanges: editor.hasUnpublishedChanges,
  };
}

export async function getAdminRoomPreviewData(
  session: AdminSession,
  roomCategoryId: string
): Promise<{
  detail: PublicRoomDetail;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
} | null> {
  const editor = await getAdminRoomEditorData(session, roomCategoryId);
  if (!editor) return null;

  const mediaById = new Map(editor.mediaLibrary.map((m) => [m.id, m]));
  const amenityById = new Map(editor.amenities.map((a) => [a.id, a]));

  const heroM = editor.draft.heroMediaId
    ? mediaById.get(editor.draft.heroMediaId)
    : undefined;

  const room: PublicRoomSummary = {
    id: editor.id,
    propertyId: editor.propertyId,
    propertySlug: editor.propertySlug,
    slug: editor.draft.slug,
    name: editor.draft.name,
    maxGuests: editor.draft.maxGuests,
    maxAdults: editor.draft.maxAdults ?? null,
    maxChildren: editor.draft.maxChildren ?? null,
    bedConfiguration: editor.draft.bedConfiguration ?? null,
    categoryLabel: null,
    bedroomCount: null,
    bathroomCount: null,
    sizeSqm: editor.draft.sizeSqm ?? null,
    shortDescription: editor.draft.shortDescription ?? null,
    fullDescription: editor.draft.fullDescription ?? null,
    bookingUrlOverride: null,
    verifiedSmoobuApartmentId: null,
    sortOrder: editor.draft.sortOrder,
    heroImage:
      heroM && heroM.previewUrl
        ? {
            id: heroM.id,
            url: heroM.previewUrl,
            alt: heroM.altText || editor.draft.name,
            caption: heroM.caption,
            width: heroM.width,
            height: heroM.height,
          }
        : null,
    amenities: editor.draft.amenityIds
      .map((id, idx) => {
        const a = amenityById.get(id);
        return a ? { ...a, sortOrder: idx } : null;
      })
      .filter(Boolean) as PublicAmenityItem[],
  };

  const gallery: PublicMediaItem[] = editor.draft.gallery
    .map((g) => {
      const m = mediaById.get(g.mediaAssetId);
      if (!m || !m.previewUrl) return null;
      return {
        id: m.id,
        url: m.previewUrl,
        alt: g.altText || m.altText || editor.draft.name,
        caption: g.caption ?? m.caption,
        width: m.width,
        height: m.height,
      };
    })
    .filter(Boolean) as PublicMediaItem[];

  const property: PublicPropertyCard = {
    id: editor.propertyId,
    slug: editor.propertySlug,
    name: editor.propertyName,
    legalName: null,
    licenceNumber: null,
    isPrimary: false,
    timezone: "Pacific/Tahiti",
    currency: "XPF",
    shortDescription: null,
    fullDescription: null,
    addressLine: null,
    city: null,
    region: null,
    postalCode: null,
    countryCode: "PF",
    latitude: null,
    longitude: null,
    googleMapsUrl: null,
    googleMapsEmbedUrl: null,
    languages: ["en", "fr"],
    checkInPolicy: null,
    checkOutPolicy: null,
    bookingMode: "enquiry_only",
    smoobuBookingUrl: null,
    bookingCtaLabel: null,
    enquiryFallbackEnabled: true,
    heroImage: null,
    ogImage: null,
    phone: null,
    phoneDigits: null,
    whatsAppUrl: null,
    rooms: [room],
    amenities: [],
  };

  return {
    detail: {
      property,
      room,
      gallery,
      siblingRooms: [],
      propertyPolicies: [],
      seo: null,
    },
    status: editor.status,
    hasUnpublishedChanges: editor.hasUnpublishedChanges,
  };
}

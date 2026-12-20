import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCronSecret } from "@/lib/env";
import {
  DEFAULT_SMOOBU_ACCOUNT_ID,
  getSmoobuCredentials,
} from "@/lib/integrations/smoobu/config";
import { buildSmoobuApartmentBookingUrl } from "@/lib/media/resolve";
import type {
  BookingComConnectionStatus,
  SmoobuConnectionStatus,
} from "@/lib/integrations/smoobu/types";
import type { BookingMode } from "@/types/database";
import type {
  AdminAccommodationMapping,
  AdminDiscoveredAccommodation,
  AdminIntegrationAccountSummary,
  AdminIntegrationsDashboardData,
  AdminPropertyBookingConfig,
} from "./integrations-types";

type AnyRow = Record<string, unknown>;

export async function getAdminIntegrationsDashboardData(): Promise<AdminIntegrationsDashboardData> {
  const supabase = await createSupabaseServerClient();
  const creds = getSmoobuCredentials();
  const cronSecretConfigured = Boolean(getCronSecret());

  const [acctRes, discRes, mapRes, propsRes, roomsRes, unitsRes] =
    await Promise.all([
      supabase
        .from("integration_accounts")
        .select(
          "id,provider,label,external_account_id,account_display_name,is_enabled,connection_status,last_verified_at,last_failed_at,last_discovery_at,last_error,booking_com_status,booking_com_notes"
        )
        .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID)
        .maybeSingle(),
      supabase
        .from("external_accommodations")
        .select(
          "id,integration_account_id,external_accommodation_id,name,max_occupancy,currency,timezone,room_type,is_available_externally,last_seen_at"
        )
        .order("name", { ascending: true }),
      supabase
        .from("external_accommodation_mappings")
        .select(
          "id,integration_account_id,external_accommodation_id,external_accommodation_name,property_id,bookable_unit_id,is_active,disabled_at,notes,updated_at"
        )
        .order("updated_at", { ascending: false }),
      supabase
        .from("properties")
        .select(
          "id,name,slug,status,booking_mode,smoobu_booking_url,smoobu_embed_url,booking_cta_label,enquiry_fallback_enabled,booking_verified_at"
        )
        .order("is_primary", { ascending: false })
        .order("name", { ascending: true }),
      supabase
        .from("room_categories")
        .select("id,property_id,name,slug,booking_url_override")
        .order("sort_order", { ascending: true }),
      supabase
        .from("bookable_units")
        .select("id,property_id,room_category_id,unit_code,unit_name,is_active")
        .order("unit_code", { ascending: true }),
    ]);

  const acctRow = acctRes.data as unknown as AnyRow | null;
  const rawStatus = String(
    acctRow?.connection_status ?? (creds ? "configured_unverified" : "not_configured")
  ) as SmoobuConnectionStatus;

  const account: AdminIntegrationAccountSummary | null = acctRow
    ? {
        id: String(acctRow.id),
        provider: "smoobu",
        label: String(acctRow.label),
        externalAccountId: (acctRow.external_account_id as string | null) ?? null,
        accountDisplayName: (acctRow.account_display_name as string | null) ?? null,
        isEnabled: Boolean(acctRow.is_enabled),
        connectionStatus:
          !creds && rawStatus !== "disabled" ? "not_configured" : rawStatus,
        lastVerifiedAt: (acctRow.last_verified_at as string | null) ?? null,
        lastFailedAt: (acctRow.last_failed_at as string | null) ?? null,
        lastDiscoveryAt: (acctRow.last_discovery_at as string | null) ?? null,
        lastError: (acctRow.last_error as string | null) ?? null,
        bookingComStatus: String(
          acctRow.booking_com_status ?? "not_established"
        ) as BookingComConnectionStatus,
        bookingComNotes: (acctRow.booking_com_notes as string | null) ?? null,
      }
    : null;

  const props = ((propsRes.data ?? []) as unknown as AnyRow[]).map((p) => ({
    id: String(p.id),
    name: String(p.name),
    slug: String(p.slug),
    status: String(p.status),
    bookingMode: (p.booking_mode as BookingMode) ?? "enquiry_only",
    smoobuBookingUrl: (p.smoobu_booking_url as string | null) ?? null,
    smoobuEmbedUrl: (p.smoobu_embed_url as string | null) ?? null,
    bookingCtaLabel: (p.booking_cta_label as string | null) ?? null,
    enquiryFallbackEnabled:
      typeof p.enquiry_fallback_enabled === "boolean"
        ? p.enquiry_fallback_enabled
        : true,
    bookingVerifiedAt: (p.booking_verified_at as string | null) ?? null,
  }));
  const propById = new Map(props.map((p) => [p.id, p]));

  const rooms = ((roomsRes.data ?? []) as unknown as AnyRow[]).map((r) => ({
    id: String(r.id),
    propertyId: String(r.property_id),
    name: String(r.name),
    slug: String(r.slug ?? ""),
    bookingUrlOverride: (r.booking_url_override as string | null) ?? null,
  }));
  const roomById = new Map(rooms.map((r) => [r.id, r]));

  const units = ((unitsRes.data ?? []) as unknown as AnyRow[]).map((u) => ({
    id: String(u.id),
    propertyId: String(u.property_id),
    roomCategoryId: String(u.room_category_id),
    unitCode: String(u.unit_code),
    unitName: String(u.unit_name),
    isActive: Boolean(u.is_active),
  }));
  const unitById = new Map(units.map((u) => [u.id, u]));

  const discovered: AdminDiscoveredAccommodation[] = (
    (discRes.data ?? []) as unknown as AnyRow[]
  ).map((d) => ({
    id: String(d.id),
    integrationAccountId: String(d.integration_account_id),
    externalAccommodationId: String(d.external_accommodation_id),
    name: String(d.name),
    maxOccupancy: typeof d.max_occupancy === "number" ? d.max_occupancy : null,
    currency: (d.currency as string | null) ?? null,
    timezone: (d.timezone as string | null) ?? null,
    roomType: (d.room_type as string | null) ?? null,
    isAvailableExternally: Boolean(d.is_available_externally),
    lastSeenAt: String(d.last_seen_at),
  }));

  const mappings: AdminAccommodationMapping[] = (
    (mapRes.data ?? []) as unknown as AnyRow[]
  ).map((m) => {
    const pid = String(m.property_id);
    const uid = String(m.bookable_unit_id);
    const prop = propById.get(pid);
    const unit = unitById.get(uid);
    const room = unit ? roomById.get(unit.roomCategoryId) : undefined;
    return {
      id: String(m.id),
      integrationAccountId: String(m.integration_account_id),
      externalAccommodationId: String(m.external_accommodation_id),
      externalAccommodationName:
        (m.external_accommodation_name as string | null) ?? null,
      propertyId: pid,
      propertyName: prop?.name ?? "Unknown property",
      propertyStatus: prop?.status ?? "draft",
      bookableUnitId: uid,
      unitCode: unit?.unitCode ?? "?",
      unitName: unit?.unitName ?? "Unknown unit",
      unitIsActive: unit?.isActive ?? false,
      roomCategoryId: unit?.roomCategoryId ?? "",
      roomCategoryName: room?.name ?? "Unknown room",
      isActive: Boolean(m.is_active),
      disabledAt: (m.disabled_at as string | null) ?? null,
      notes: (m.notes as string | null) ?? null,
      updatedAt: String(m.updated_at),
    };
  });

  const activeMappings = mappings.filter((m) => m.isActive);
  const mappedExternalIds = new Set(
    activeMappings.map((m) => m.externalAccommodationId)
  );
  const mappedUnitIds = new Set(activeMappings.map((m) => m.bookableUnitId));

  const bookingConfigs: AdminPropertyBookingConfig[] = props.map((p) => {
    const pUnits = units.filter((u) => u.propertyId === p.id && u.isActive);
    const pMapped = activeMappings.filter((m) => m.propertyId === p.id);
    const pRooms = rooms.filter((r) => r.propertyId === p.id);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status,
      bookingMode: p.bookingMode,
      smoobuBookingUrl: p.smoobuBookingUrl,
      smoobuEmbedUrl: p.smoobuEmbedUrl,
      bookingCtaLabel: p.bookingCtaLabel,
      enquiryFallbackEnabled: p.enquiryFallbackEnabled,
      bookingVerifiedAt: p.bookingVerifiedAt,
      mappedUnitCount: pMapped.length,
      activeUnitCount: pUnits.length,
      roomLinks: pRooms.map((r) => {
        const match = pMapped.find((m) => m.roomCategoryId === r.id);
        const mappedExternalId = match?.externalAccommodationId ?? null;
        return {
          roomCategoryId: r.id,
          name: r.name,
          slug: r.slug,
          bookingUrlOverride: r.bookingUrlOverride,
          mappedExternalId,
          autoBookingUrl: mappedExternalId
            ? buildSmoobuApartmentBookingUrl(p.smoobuBookingUrl, mappedExternalId)
            : null,
        };
      }),
    };
  });

  return {
    credentialsConfigured: Boolean(creds),
    webhookSecretConfigured: Boolean(creds?.webhookSecret),
    cronSecretConfigured,
    account,
    discovered,
    mappings,
    properties: props.map((p) => ({ id: p.id, name: p.name, status: p.status })),
    rooms: rooms.map((r) => ({ id: r.id, propertyId: r.propertyId, name: r.name })),
    units,
    bookingConfigs,
    stats: {
      discoveredCount: discovered.length,
      mappedActiveCount: activeMappings.length,
      unmappedExternalCount: discovered.filter(
        (d) => !mappedExternalIds.has(d.externalAccommodationId)
      ).length,
      unmappedLocalUnitCount: units.filter(
        (u) => u.isActive && !mappedUnitIds.has(u.id)
      ).length,
    },
  };
}

"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  DEFAULT_SMOOBU_ACCOUNT_ID,
  SmoobuApiError,
  discoverSmoobuAccommodations,
  getSmoobuCredentials,
  mapErrorCodeToConnectionStatus,
  sanitizeSmoobuBookingUrl,
  sanitizeSmoobuEmbedUrl,
  testSmoobuConnection,
} from "@/lib/integrations/smoobu";

type ActionResult<T = Record<string, unknown>> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const uuidSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

export async function testSmoobuConnectionAction(): Promise<
  ActionResult<{ status: string; displayName?: string; message: string }>
> {
  const session = await requireAdminSession({ module: "integrations" });
  const supabase = await createSupabaseServerClient();
  const creds = getSmoobuCredentials();

  await writeActivityLog({
    actorId: session.userId,
    action: "smoobu_connection_tested",
    entityType: "integration_account",
    entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
    metadata: { credentialsConfigured: Boolean(creds) },
  });

  if (!creds) {
    await supabase
      .from("integration_accounts")
      .update({
        connection_status: "not_configured",
        last_error: "SMOOBU_API_KEY and SMOOBU_API_SECRET are not configured on the server.",
      })
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

    revalidatePath("/admin/integrations");
    return {
      ok: false,
      error:
        "Smoobu API credentials are not configured on the server. Set SMOOBU_API_KEY and SMOOBU_API_SECRET securely before testing.",
    };
  }

  try {
    const profile = await testSmoobuConnection();
    await supabase
      .from("integration_accounts")
      .update({
        external_account_id: profile.externalAccountId,
        account_display_name: profile.displayName,
        connection_status: "connected_verified",
        is_enabled: true,
        last_verified_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

    await writeActivityLog({
      actorId: session.userId,
      action: "smoobu_connection_succeeded",
      entityType: "integration_account",
      entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
      metadata: { externalAccountId: profile.externalAccountId },
    });

    revalidatePath("/admin/integrations");
    return {
      ok: true,
      data: {
        status: "connected_verified",
        displayName: profile.displayName,
        message: `Verified read-only connection to ${profile.displayName}.`,
      },
    };
  } catch (err) {
    const apiErr =
      err instanceof SmoobuApiError
        ? err
        : new SmoobuApiError("network_error", "Unexpected error contacting Smoobu.");
    const mappedStatus = mapErrorCodeToConnectionStatus(apiErr.code);

    await supabase
      .from("integration_accounts")
      .update({
        connection_status: mappedStatus,
        last_failed_at: new Date().toISOString(),
        last_error: apiErr.message,
      })
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

    await writeActivityLog({
      actorId: session.userId,
      action: "smoobu_connection_failed",
      entityType: "integration_account",
      entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
      metadata: { code: apiErr.code, statusCode: apiErr.statusCode },
    });

    revalidatePath("/admin/integrations");
    return { ok: false, error: apiErr.message };
  }
}

export async function refreshSmoobuAccommodationsAction(): Promise<
  ActionResult<{ count: number }>
> {
  const session = await requireAdminSession({ module: "integrations" });
  const creds = getSmoobuCredentials();
  if (!creds) {
    return {
      ok: false,
      error: "Cannot discover accommodations until SMOOBU_API_KEY and SMOOBU_API_SECRET are configured.",
    };
  }

  try {
    const list = await discoverSmoobuAccommodations();
    const supabase = await createSupabaseServerClient();
    const nowIso = new Date().toISOString();

    const seenIds = new Set(list.map((item) => item.externalAccommodationId));

    if (list.length > 0) {
      await supabase.from("external_accommodations").upsert(
        list.map((item) => ({
          integration_account_id: DEFAULT_SMOOBU_ACCOUNT_ID,
          external_accommodation_id: item.externalAccommodationId,
          name: item.name,
          max_occupancy: item.maxOccupancy,
          currency: item.currency,
          timezone: item.timezone,
          room_type: item.roomType,
          is_available_externally: true,
          last_seen_at: nowIso,
          raw_summary: item.rawSummary,
        })),
        { onConflict: "integration_account_id,external_accommodation_id" }
      );
    }

    const { data: existingRows } = await supabase
      .from("external_accommodations")
      .select("id,external_accommodation_id")
      .eq("integration_account_id", DEFAULT_SMOOBU_ACCOUNT_ID);

    const staleIds = (existingRows ?? [])
      .filter((row) => !seenIds.has(String(row.external_accommodation_id)))
      .map((row) => row.id);
    if (staleIds.length > 0) {
      await supabase
        .from("external_accommodations")
        .update({ is_available_externally: false })
        .in("id", staleIds);
    }

    await supabase
      .from("integration_accounts")
      .update({ last_discovery_at: nowIso })
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

    await writeActivityLog({
      actorId: session.userId,
      action: "smoobu_accommodations_refreshed",
      entityType: "integration_account",
      entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
      metadata: { discoveredCount: list.length },
    });

    revalidatePath("/admin/integrations");
    return { ok: true, data: { count: list.length } };
  } catch (err) {
    const message =
      err instanceof SmoobuApiError
        ? err.message
        : "Failed to refresh Smoobu accommodations.";
    return { ok: false, error: message };
  }
}

const mappingSchema = z.object({
  externalAccommodationId: z.string().trim().min(1).max(120),
  externalAccommodationName: z.string().trim().max(200).optional(),
  propertyId: uuidSchema,
  bookableUnitId: uuidSchema,
  notes: z.string().trim().max(400).optional(),
});

export async function upsertAccommodationMappingAction(input: {
  externalAccommodationId: string;
  externalAccommodationName?: string;
  propertyId: string;
  bookableUnitId: string;
  notes?: string;
}): Promise<ActionResult<{ mappingId: string }>> {
  const session = await requireAdminSession({ module: "integrations" });
  const parsed = mappingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid mapping details." };
  }

  const { externalAccommodationId, externalAccommodationName, propertyId, bookableUnitId, notes } = parsed.data;
  const supabase = await createSupabaseServerClient();

  const { data: unit } = await supabase
    .from("bookable_units")
    .select("id,property_id,unit_name")
    .eq("id", bookableUnitId)
    .maybeSingle();

  if (!unit || String(unit.property_id) !== propertyId) {
    return {
      ok: false,
      error: "Selected bookable unit does not belong to the chosen property.",
    };
  }

  const { data: created, error } = await supabase
    .from("external_accommodation_mappings")
    .upsert(
      {
        integration_account_id: DEFAULT_SMOOBU_ACCOUNT_ID,
        external_accommodation_id: externalAccommodationId,
        external_accommodation_name: externalAccommodationName || null,
        property_id: propertyId,
        bookable_unit_id: bookableUnitId,
        is_active: true,
        disabled_at: null,
        notes: notes || null,
      },
      { onConflict: "integration_account_id,external_accommodation_id" }
    )
    .select("id")
    .single();

  if (error || !created) {
    return {
      ok: false,
      error: error?.message ?? "Could not save mapping (check for duplicate active unit assignment).",
    };
  }

  await writeActivityLog({
    actorId: session.userId,
    action: "smoobu_mapping_saved",
    entityType: "external_accommodation_mapping",
    entityId: String(created.id),
    propertyId,
    metadata: { externalAccommodationId, bookableUnitId },
  });

  revalidatePublicBookingPaths();
  return { ok: true, data: { mappingId: String(created.id) } };
}

export async function disableAccommodationMappingAction(
  mappingId: string
): Promise<ActionResult<{ disabled: true }>> {
  const session = await requireAdminSession({ module: "integrations" });
  if (!uuidSchema.safeParse(mappingId).success) {
    return { ok: false, error: "Invalid mapping ID." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("external_accommodation_mappings")
    .update({ is_active: false, disabled_at: new Date().toISOString() })
    .eq("id", mappingId);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: session.userId,
    action: "smoobu_mapping_disabled",
    entityType: "external_accommodation_mapping",
    entityId: mappingId,
  });

  revalidatePublicBookingPaths();
  return { ok: true, data: { disabled: true } };
}

const bookingConfigSchema = z.object({
  propertyId: uuidSchema,
  bookingMode: z.enum(["enquiry_only", "smoobu_link", "smoobu_embed"]),
  smoobuBookingUrl: z.string().trim().max(500).optional(),
  smoobuEmbedUrl: z.string().trim().max(500).optional(),
  bookingCtaLabel: z.string().trim().max(40).optional(),
  enquiryFallbackEnabled: z.boolean().optional(),
});

function revalidatePublicBookingPaths() {
  invalidatePublishedContent();
  for (const p of [
    "/admin/integrations",
    "/",
    "/booking",
    "/rooms",
    "/properties",
    "/about",
    "/experiences",
    "/gallery",
    "/contact",
  ]) {
    revalidatePath(p);
  }
}

export async function updatePropertyBookingConfigAction(input: {
  propertyId: string;
  bookingMode: "enquiry_only" | "smoobu_link" | "smoobu_embed";
  smoobuBookingUrl?: string;
  smoobuEmbedUrl?: string;
  bookingCtaLabel?: string;
  enquiryFallbackEnabled?: boolean;
}): Promise<ActionResult<{ updated: true }>> {
  const session = await requireAdminSession({ module: "integrations" });
  const parsed = bookingConfigSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid booking config." };
  }

  const {
    propertyId,
    bookingMode,
    smoobuBookingUrl,
    smoobuEmbedUrl,
    bookingCtaLabel,
    enquiryFallbackEnabled,
  } = parsed.data;
  const safeHosted = smoobuBookingUrl ? sanitizeSmoobuBookingUrl(smoobuBookingUrl) : null;
  const safeEmbed = smoobuEmbedUrl ? sanitizeSmoobuEmbedUrl(smoobuEmbedUrl) : null;

  if (bookingCtaLabel && /<[^>]*>|javascript:/i.test(bookingCtaLabel)) {
    return {
      ok: false,
      error: "Booking CTA label must be plain text without HTML or script markup.",
    };
  }
  if (smoobuBookingUrl && !safeHosted) {
    return {
      ok: false,
      error: "Hosted booking URL must be an HTTPS URL on login.smoobu.com or booking.smoobu.com.",
    };
  }
  if (smoobuEmbedUrl && !safeEmbed) {
    return {
      ok: false,
      error: "Embed URL must be an HTTPS booking-tool/iframe URL on login.smoobu.com or booking.smoobu.com.",
    };
  }
  if (bookingMode === "smoobu_link" && !safeHosted) {
    return {
      ok: false,
      error: "Enter a verified Smoobu hosted booking URL before enabling Hosted Link mode.",
    };
  }
  if (bookingMode === "smoobu_embed" && !safeEmbed) {
    return {
      ok: false,
      error: "Enter a verified Smoobu iframe URL before enabling Embedded mode.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("properties")
    .update({
      booking_mode: bookingMode,
      smoobu_booking_url: safeHosted,
      smoobu_embed_url: safeEmbed,
      booking_cta_label: bookingCtaLabel?.trim() || null,
      enquiry_fallback_enabled:
        typeof enquiryFallbackEnabled === "boolean" ? enquiryFallbackEnabled : true,
      booking_verified_at: bookingMode === "enquiry_only" ? null : new Date().toISOString(),
    })
    .eq("id", propertyId);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: session.userId,
    action: "booking_config_updated",
    entityType: "property",
    entityId: propertyId,
    propertyId,
    metadata: {
      bookingMode,
      hasHostedUrl: Boolean(safeHosted),
      hasEmbedUrl: Boolean(safeEmbed),
      enquiryFallbackEnabled: enquiryFallbackEnabled ?? true,
    },
  });

  revalidatePublicBookingPaths();
  return { ok: true, data: { updated: true } };
}

const roomBookingUrlSchema = z.object({
  roomCategoryId: uuidSchema,
  bookingUrlOverride: z.string().trim().max(500).optional(),
});

export async function updateRoomBookingUrlAction(input: {
  roomCategoryId: string;
  bookingUrlOverride?: string;
}): Promise<ActionResult<{ updated: true }>> {
  const session = await requireAdminSession({ module: "integrations" });
  const parsed = roomBookingUrlSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid booking URL." };
  }

  const rawUrl = parsed.data.bookingUrlOverride?.trim() ?? "";
  const safeUrl = rawUrl ? sanitizeSmoobuBookingUrl(rawUrl) : null;

  if (rawUrl && !safeUrl) {
    return {
      ok: false,
      error: "Accommodation booking URL must be an HTTPS URL on booking.smoobu.com or login.smoobu.com.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("room_categories")
    .update({
      booking_url_override: safeUrl,
      updated_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.roomCategoryId);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: session.userId,
    action: "room_booking_url_updated",
    entityType: "room_category",
    entityId: parsed.data.roomCategoryId,
    metadata: { hasOverrideUrl: Boolean(safeUrl) },
  });

  revalidatePublicBookingPaths();
  return { ok: true, data: { updated: true } };
}

const bookingComSchema = z.object({
  status: z.enum([
    "confirmed",
    "client_reported_unverified",
    "not_established",
    "unavailable",
  ]),
  notes: z.string().trim().max(500).optional(),
});

export async function updateBookingComStatusAction(input: {
  status: "confirmed" | "client_reported_unverified" | "not_established" | "unavailable";
  notes?: string;
}): Promise<ActionResult<{ updated: true }>> {
  const session = await requireAdminSession({ module: "integrations" });
  const parsed = bookingComSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid Booking.com status." };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("integration_accounts")
    .update({
      booking_com_status: parsed.data.status,
      booking_com_notes: parsed.data.notes || null,
    })
    .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: session.userId,
    action: "booking_com_status_updated",
    entityType: "integration_account",
    entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
    metadata: { bookingComStatus: parsed.data.status },
  });

  revalidatePath("/admin/integrations");
  return { ok: true, data: { updated: true } };
}

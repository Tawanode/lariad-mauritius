"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/auth/session";
import { writeActivityLog } from "@/lib/auth/audit";
import { canAccessProperty } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEFAULT_SMOOBU_ACCOUNT_ID } from "@/lib/integrations/smoobu/config";
import { runReservationSync } from "@/lib/integrations/smoobu/sync-service";

type ActionResult<T = Record<string, unknown>> =
  | { ok: true; data: T }
  | { ok: false; error: string };

const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);

const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const addNoteSchema = z.object({
  reservationId: uuidSchema,
  note: z.string().trim().min(1, "Note cannot be empty.").max(2000),
});

export async function addReservationNoteAction(input: {
  reservationId: string;
  note: string;
}): Promise<ActionResult<{ id: string }>> {
  const session = await requireAdminSession({ module: "reservations" });
  if (
    session.profile.role !== "super_admin" &&
    session.profile.role !== "property_manager"
  ) {
    return {
      ok: false,
      error: "Only Super Admins and Property Managers can add internal reservation notes.",
    };
  }

  const parsed = addNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid note." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: resRow, error: lookupError } = await supabase
    .from("reservations")
    .select("id,property_id")
    .eq("id", parsed.data.reservationId)
    .maybeSingle();

  if (lookupError || !resRow) {
    return { ok: false, error: "Reservation not found or inaccessible." };
  }

  const propertyId = (resRow.property_id as string | null) ?? null;
  if (
    session.profile.role !== "super_admin" &&
    (!propertyId ||
      !canAccessProperty(
        session.profile.role,
        session.assignedPropertyIds,
        propertyId,
        session.profile.isActive
      ))
  ) {
    return { ok: false, error: "You do not have access to this property's reservations." };
  }

  const { data: created, error } = await supabase
    .from("reservation_notes")
    .insert({
      reservation_id: parsed.data.reservationId,
      author_id: session.userId,
      note: parsed.data.note,
    })
    .select("id")
    .single();

  if (error || !created) {
    return { ok: false, error: error?.message ?? "Failed to save note." };
  }

  await writeActivityLog({
    actorId: session.userId,
    action: "reservation_note_added",
    entityType: "reservation",
    entityId: parsed.data.reservationId,
    propertyId,
    metadata: { noteLength: parsed.data.note.length },
  });

  revalidatePath(`/admin/reservations/${parsed.data.reservationId}`);
  return { ok: true, data: { id: String(created.id) } };
}

const manualSyncSchema = z.object({
  triggerType: z.enum(["initial", "manual"]).optional(),
  dateFrom: isoDateSchema.optional().or(z.literal("")),
  dateTo: isoDateSchema.optional().or(z.literal("")),
});

export async function triggerManualSyncAction(input?: {
  triggerType?: "initial" | "manual";
  dateFrom?: string;
  dateTo?: string;
}): Promise<
  ActionResult<{
    status: string;
    reason?: string;
    recordsFetched: number;
    recordsCreated: number;
    recordsUpdated: number;
    recordsCancelled: number;
    unmappedCount: number;
    eventsProcessed: number;
    durationMs: number;
  }>
> {
  const session = await requireAdminSession({ module: "integrations" });
  if (session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can trigger reservation synchronization." };
  }

  const parsed = manualSyncSchema.safeParse(input ?? {});
  if (!parsed.success) {
    return { ok: false, error: "Invalid date range. Use YYYY-MM-DD format." };
  }

  const dateFrom = parsed.data.dateFrom || undefined;
  const dateTo = parsed.data.dateTo || undefined;

  if (dateFrom && dateTo && dateFrom > dateTo) {
    return { ok: false, error: "Start date must be on or before end date." };
  }

  if (dateFrom && dateTo) {
    const diffDays =
      (new Date(`${dateTo}T00:00:00Z`).getTime() -
        new Date(`${dateFrom}T00:00:00Z`).getTime()) /
      (1000 * 60 * 60 * 24);
    if (diffDays > 366) {
      return {
        ok: false,
        error: "Bounded import range cannot exceed 366 days per run.",
      };
    }
  }

  const summary = await runReservationSync({
    triggerType: parsed.data.triggerType ?? "manual",
    triggeredBy: session.userId,
    accountId: DEFAULT_SMOOBU_ACCOUNT_ID,
    dateFrom,
    dateTo,
    useServiceRole: false,
  });

  await writeActivityLog({
    actorId: session.userId,
    action: "smoobu_sync_triggered",
    entityType: "integration_account",
    entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
    metadata: {
      triggerType: parsed.data.triggerType ?? "manual",
      status: summary.status,
      reason: summary.reason ?? null,
      recordsFetched: summary.recordsFetched,
      recordsCreated: summary.recordsCreated,
      recordsUpdated: summary.recordsUpdated,
      unmappedCount: summary.unmappedCount,
      dateFrom: dateFrom ?? null,
      dateTo: dateTo ?? null,
    },
  });

  revalidatePath("/admin/integrations");
  revalidatePath("/admin/reservations");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin");

  if (summary.status === "failed") {
    return {
      ok: false,
      error: summary.errorMessage ?? "Synchronization failed. Check sync logs for details.",
    };
  }

  return {
    ok: true,
    data: {
      status: summary.status,
      reason: summary.reason,
      recordsFetched: summary.recordsFetched,
      recordsCreated: summary.recordsCreated,
      recordsUpdated: summary.recordsUpdated,
      recordsCancelled: summary.recordsCancelled,
      unmappedCount: summary.unmappedCount,
      eventsProcessed: summary.eventsProcessed,
      durationMs: summary.durationMs,
    },
  };
}

export async function toggleScheduledSyncAction(
  enabled: boolean
): Promise<ActionResult<{ syncEnabled: boolean }>> {
  const session = await requireAdminSession({ module: "integrations" });
  if (session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can modify scheduled sync settings." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("integration_accounts")
    .update({ sync_enabled: Boolean(enabled) })
    .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID);

  if (error) {
    return { ok: false, error: error.message };
  }

  await writeActivityLog({
    actorId: session.userId,
    action: enabled ? "smoobu_scheduled_sync_enabled" : "smoobu_scheduled_sync_paused",
    entityType: "integration_account",
    entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
    metadata: { syncEnabled: Boolean(enabled) },
  });

  revalidatePath("/admin/integrations");
  revalidatePath("/admin");
  return { ok: true, data: { syncEnabled: Boolean(enabled) } };
}

export async function reconcileUnmappedReservationsAction(): Promise<
  ActionResult<{ reconciledCount: number }>
> {
  const session = await requireAdminSession({ module: "reservations" });
  if (session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can reconcile unmapped reservations." };
  }

  const supabase = await createSupabaseServerClient();
  const [mapsRes, unitsRes, unmappedRes] = await Promise.all([
    supabase
      .from("external_accommodation_mappings")
      .select("id,external_accommodation_id,property_id,bookable_unit_id")
      .eq("integration_account_id", DEFAULT_SMOOBU_ACCOUNT_ID)
      .eq("is_active", true),
    supabase.from("bookable_units").select("id,room_category_id"),
    supabase
      .from("reservations")
      .select("id,external_accommodation_id")
      .eq("integration_account_id", DEFAULT_SMOOBU_ACCOUNT_ID)
      .eq("mapping_status", "unmapped")
      .limit(500),
  ]);

  const unitRoomMap = new Map<string, string>();
  for (const u of unitsRes.data ?? []) {
    unitRoomMap.set(String(u.id), String(u.room_category_id));
  }

  const mapByExt = new Map<
    string,
    { mappingId: string; propertyId: string; bookableUnitId: string; roomCategoryId: string | null }
  >();
  for (const m of mapsRes.data ?? []) {
    const unitId = String(m.bookable_unit_id);
    mapByExt.set(String(m.external_accommodation_id), {
      mappingId: String(m.id),
      propertyId: String(m.property_id),
      bookableUnitId: unitId,
      roomCategoryId: unitRoomMap.get(unitId) ?? null,
    });
  }

  const rowIdsByExt = new Map<string, string[]>();
  for (const row of unmappedRes.data ?? []) {
    const extId = row.external_accommodation_id
      ? String(row.external_accommodation_id)
      : "";
    if (!extId || !mapByExt.has(extId)) continue;
    const list = rowIdsByExt.get(extId) ?? [];
    list.push(String(row.id));
    rowIdsByExt.set(extId, list);
  }

  let reconciledCount = 0;
  const groupResults = await Promise.all(
    Array.from(rowIdsByExt.entries()).map(async ([extId, ids]) => {
      const resolved = mapByExt.get(extId)!;
      let groupCount = 0;
      for (let i = 0; i < ids.length; i += 100) {
        const chunk = ids.slice(i, i + 100);
        const { error } = await supabase
          .from("reservations")
          .update({
            property_id: resolved.propertyId,
            room_category_id: resolved.roomCategoryId,
            bookable_unit_id: resolved.bookableUnitId,
            mapping_id: resolved.mappingId,
            mapping_status: "mapped",
          })
          .in("id", chunk);
        if (!error) groupCount += chunk.length;
      }
      return groupCount;
    })
  );
  reconciledCount = groupResults.reduce((sum, n) => sum + n, 0);

  await writeActivityLog({
    actorId: session.userId,
    action: "reservations_unmapped_reconciled",
    entityType: "integration_account",
    entityId: DEFAULT_SMOOBU_ACCOUNT_ID,
    metadata: { reconciledCount },
  });

  revalidatePath("/admin/reservations");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/integrations");
  revalidatePath("/admin");
  return { ok: true, data: { reconciledCount } };
}

export async function retryWebhookEventAction(
  eventId: string
): Promise<ActionResult<{ requeued: true }>> {
  const session = await requireAdminSession({ module: "integrations" });
  if (session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can retry webhook events." };
  }
  if (!uuidSchema.safeParse(eventId).success) {
    return { ok: false, error: "Invalid webhook event ID." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("webhook_events")
    .update({
      processing_status: "retry_pending",
      next_retry_at: new Date().toISOString(),
      error_message: null,
    })
    .eq("id", eventId);

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: session.userId,
    action: "smoobu_webhook_requeued",
    entityType: "webhook_event",
    entityId: eventId,
  });

  revalidatePath("/admin/integrations");
  return { ok: true, data: { requeued: true } };
}

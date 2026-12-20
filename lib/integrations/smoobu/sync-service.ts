import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  DEFAULT_SMOOBU_ACCOUNT_ID,
  getSmoobuCredentials,
} from "./config";
import { SmoobuClient } from "./client";
import { SmoobuApiError } from "./errors";
import {
  normalizeSmoobuReservation,
  shouldApplyExternalUpdate,
  type NormalizedReservationStatus,
  type NormalizedSmoobuReservation,
} from "./reservation-normalizer";

const SYNC_LOCK_TTL_SECONDS = 300;
const STALE_WEBHOOK_MS = 5 * 60 * 1000;
const MAX_PAGES_PER_RUN = 5;
const MAX_EVENTS_PER_RUN = 20;

export interface SyncRunSummary {
  status: "succeeded" | "partial" | "failed" | "skipped";
  reason?: string;
  runId?: string;
  recordsFetched: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsCancelled: number;
  unmappedCount: number;
  eventsProcessed: number;
  staleEventsRecovered: number;
  importStatus: "idle" | "in_progress" | "completed" | "partial_failure";
  nextPage: number;
  totalPages: number | null;
  durationMs: number;
  errorMessage?: string;
}

async function getDbClient(useServiceRole: boolean): Promise<SupabaseClient> {
  if (useServiceRole) {
    return createSupabaseAdminClient();
  }
  return createSupabaseServerClient();
}

/**
 * Atomic, ownership-aware fencing lock acquired via SECURITY INVOKER RPC.
 */
async function acquireSyncLock(
  supabase: SupabaseClient,
  accountId: string
): Promise<string | null> {
  const token = crypto.randomUUID();
  const { data, error } = await supabase.rpc("acquire_sync_lock", {
    p_account_id: accountId,
    p_token: token,
    p_ttl_seconds: SYNC_LOCK_TTL_SECONDS,
  });
  if (error || data !== true) {
    return null;
  }
  return token;
}

async function renewSyncLock(
  supabase: SupabaseClient,
  accountId: string,
  token: string
): Promise<boolean> {
  const { data, error } = await supabase.rpc("renew_sync_lock", {
    p_account_id: accountId,
    p_token: token,
    p_ttl_seconds: SYNC_LOCK_TTL_SECONDS,
  });
  return !error && data === true;
}

async function releaseSyncLock(
  supabase: SupabaseClient,
  accountId: string,
  token: string
): Promise<void> {
  await supabase.rpc("release_sync_lock", {
    p_account_id: accountId,
    p_token: token,
  });
}

interface MappingLookup {
  mappingId: string;
  propertyId: string;
  bookableUnitId: string;
  roomCategoryId: string | null;
}

async function loadActiveMappings(
  supabase: SupabaseClient,
  accountId: string
): Promise<Map<string, MappingLookup>> {
  const [mapRes, unitsRes] = await Promise.all([
    supabase
      .from("external_accommodation_mappings")
      .select("id,external_accommodation_id,property_id,bookable_unit_id")
      .eq("integration_account_id", accountId)
      .eq("is_active", true),
    supabase.from("bookable_units").select("id,room_category_id"),
  ]);

  const unitRoomMap = new Map<string, string>();
  for (const u of unitsRes.data ?? []) {
    unitRoomMap.set(String(u.id), String(u.room_category_id));
  }

  const out = new Map<string, MappingLookup>();
  for (const m of mapRes.data ?? []) {
    const unitId = String(m.bookable_unit_id);
    out.set(String(m.external_accommodation_id), {
      mappingId: String(m.id),
      propertyId: String(m.property_id),
      bookableUnitId: unitId,
      roomCategoryId: unitRoomMap.get(unitId) ?? null,
    });
  }
  return out;
}

/**
 * Idempotently upserts a normalized reservation while preserving internal
 * `reservation_notes` and enforcing out-of-order / resurrection protection.
 */
export async function upsertNormalizedReservation(
  supabase: SupabaseClient,
  accountId: string,
  normalized: NormalizedSmoobuReservation,
  mappings: Map<string, MappingLookup>
): Promise<"created" | "updated" | "skipped_stale" | "cancelled"> {
  const { data: existing } = await supabase
    .from("reservations")
    .select("id,status,external_updated_at,property_id,bookable_unit_id,room_category_id,mapping_id,mapping_status")
    .eq("integration_account_id", accountId)
    .eq("external_reservation_id", normalized.externalReservationId)
    .maybeSingle();

  if (existing) {
    const decision = shouldApplyExternalUpdate(
      {
        status: String(existing.status) as NormalizedReservationStatus,
        externalUpdatedAt: (existing.external_updated_at as string | null) ?? null,
      },
      {
        status: normalized.status,
        externalUpdatedAt: normalized.externalUpdatedAt,
      }
    );
    if (!decision.apply) {
      return "skipped_stale";
    }
  }

  const resolved = normalized.externalAccommodationId
    ? mappings.get(normalized.externalAccommodationId) ?? null
    : null;

  // Preserve historical attribution if already mapped
  const keepHistorical =
    existing && existing.mapping_status === "mapped" && existing.property_id;

  const propertyId = keepHistorical
    ? (existing.property_id as string)
    : resolved?.propertyId ?? null;
  const bookableUnitId = keepHistorical
    ? (existing.bookable_unit_id as string | null)
    : resolved?.bookableUnitId ?? null;
  const roomCategoryId = keepHistorical
    ? (existing.room_category_id as string | null)
    : resolved?.roomCategoryId ?? null;
  const mappingId = keepHistorical
    ? (existing.mapping_id as string | null)
    : resolved?.mappingId ?? null;
  const mappingStatus = propertyId ? "mapped" : "unmapped";

  const payload = {
    integration_account_id: accountId,
    external_reservation_id: normalized.externalReservationId,
    external_reference: normalized.externalReference,
    external_accommodation_id: normalized.externalAccommodationId,
    property_id: propertyId,
    room_category_id: roomCategoryId,
    bookable_unit_id: bookableUnitId,
    mapping_id: mappingId,
    mapping_status: mappingStatus,
    channel_id: normalized.channelId,
    channel_name: normalized.channelName,
    source_classification: normalized.sourceClassification,
    status: normalized.status,
    arrival_date: normalized.arrivalDate,
    departure_date: normalized.departureDate,
    arrival_time: normalized.arrivalTime,
    departure_time: normalized.departureTime,
    adults: normalized.adults,
    children: normalized.children,
    guest_name: normalized.guestName,
    guest_email: normalized.guestEmail,
    guest_phone: normalized.guestPhone,
    guest_language: normalized.guestLanguage,
    special_requests: normalized.specialRequests,
    total_price: normalized.totalPrice,
    currency: normalized.currency,
    commission_included: normalized.commissionIncluded,
    prepayment_amount: normalized.prepaymentAmount,
    payment_status: normalized.paymentStatus,
    external_created_at: normalized.externalCreatedAt,
    external_updated_at: normalized.externalUpdatedAt,
    is_deleted_externally: normalized.isDeletedExternally,
    synced_at: new Date().toISOString(),
  };

  if (existing) {
    await supabase
      .from("reservations")
      .update(payload)
      .eq("id", existing.id);
    if (normalized.status === "cancelled" || normalized.status === "deleted") {
      return "cancelled";
    }
    return "updated";
  }

  await supabase.from("reservations").insert(payload);
  return normalized.status === "cancelled" || normalized.status === "deleted"
    ? "cancelled"
    : "created";
}

/**
 * Recovers webhook rows stuck in 'processing' beyond STALE_WEBHOOK_MS (e.g. Worker timeout/crash).
 */
async function recoverStaleWebhookEvents(
  supabase: SupabaseClient,
  accountId: string
): Promise<number> {
  const cutoffIso = new Date(Date.now() - STALE_WEBHOOK_MS).toISOString();
  const { data: staleRows } = await supabase
    .from("webhook_events")
    .select("id,retry_count")
    .eq("integration_account_id", accountId)
    .eq("processing_status", "processing")
    .lt("processing_started_at", cutoffIso)
    .limit(50);

  let recovered = 0;
  for (const row of staleRows ?? []) {
    const retries = Number(row.retry_count ?? 0) + 1;
    const nextStatus = retries >= 3 ? "failed" : "retry_pending";
    const { error } = await supabase
      .from("webhook_events")
      .update({
        processing_status: nextStatus,
        retry_count: retries,
        next_retry_at: new Date().toISOString(),
        error_message: "Recovered from stale processing state.",
      })
      .eq("id", row.id)
      .eq("processing_status", "processing");
    if (!error) recovered += 1;
  }
  return recovered;
}

/**
 * Fetch-on-notification processor for durable webhook event rows.
 */
async function processWebhookEventsQueue(
  supabase: SupabaseClient,
  client: SmoobuClient,
  accountId: string,
  mappings: Map<string, MappingLookup>
): Promise<{ processedCount: number; staleRecovered: number }> {
  const staleRecovered = await recoverStaleWebhookEvents(supabase, accountId);

  const nowIso = new Date().toISOString();
  const { data: events } = await supabase
    .from("webhook_events")
    .select("id,action,external_resource_id,retry_count")
    .eq("integration_account_id", accountId)
    .in("processing_status", ["received", "pending", "retry_pending"])
    .or(`next_retry_at.is.null,next_retry_at.lte.${nowIso}`)
    .order("received_at", { ascending: true })
    .limit(MAX_EVENTS_PER_RUN);

  let processedCount = 0;

  for (const evt of events ?? []) {
    const action = String(evt.action ?? "");
    const resId = evt.external_resource_id ? String(evt.external_resource_id) : "";

    if (
      !resId ||
      !["newReservation", "updateReservation", "cancelReservation", "deleteReservation"].includes(action)
    ) {
      await supabase
        .from("webhook_events")
        .update({ processing_status: "ignored", processed_at: new Date().toISOString() })
        .eq("id", evt.id);
      continue;
    }

    await supabase
      .from("webhook_events")
      .update({
        processing_status: "processing",
        processing_started_at: new Date().toISOString(),
      })
      .eq("id", evt.id);

    try {
      if (action === "deleteReservation") {
        await supabase
          .from("reservations")
          .update({
            status: "deleted",
            is_deleted_externally: true,
            synced_at: new Date().toISOString(),
          })
          .eq("integration_account_id", accountId)
          .eq("external_reservation_id", resId);
      } else {
        const authoritative = await client.getReservationById(resId);
        const normalized = normalizeSmoobuReservation(authoritative, {
          eventAction: action,
        });
        if (normalized) {
          await upsertNormalizedReservation(supabase, accountId, normalized, mappings);
        }
      }

      await supabase
        .from("webhook_events")
        .update({
          processing_status: "processed",
          error_message: null,
          processed_at: new Date().toISOString(),
        })
        .eq("id", evt.id);
      processedCount += 1;
    } catch (err) {
      const retries = Number(evt.retry_count ?? 0) + 1;
      const msg = err instanceof Error ? err.message : "Webhook processing failed.";
      // Honor full provider Retry-After delay (even > 15m), capped only at 24h sanity bound
      const providerBackoffMs =
        err instanceof SmoobuApiError && typeof err.retryAfterMs === "number"
          ? Math.min(err.retryAfterMs, 24 * 60 * 60_000)
          : 0;
      const delayMs = Math.max(retries * 60_000, providerBackoffMs);
      await supabase
        .from("webhook_events")
        .update({
          processing_status: retries >= 3 ? "failed" : "retry_pending",
          retry_count: retries,
          next_retry_at: new Date(Date.now() + delayMs).toISOString(),
          error_message: msg.slice(0, 300),
        })
        .eq("id", evt.id);
    }
  }

  return { processedCount, staleRecovered };
}

export async function runReservationSync(params: {
  triggerType: "initial" | "webhook" | "scheduled" | "manual";
  triggeredBy?: string | null;
  accountId?: string;
  dateFrom?: string;
  dateTo?: string;
  useServiceRole?: boolean;
}): Promise<SyncRunSummary> {
  const startedMs = Date.now();
  const accountId = params.accountId ?? DEFAULT_SMOOBU_ACCOUNT_ID;

  if (!getSmoobuCredentials()) {
    return {
      status: "skipped",
      reason: "smoobu_not_configured",
      recordsFetched: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsCancelled: 0,
      unmappedCount: 0,
      eventsProcessed: 0,
      staleEventsRecovered: 0,
      importStatus: "idle",
      nextPage: 1,
      totalPages: null,
      durationMs: Date.now() - startedMs,
    };
  }

  const supabase = await getDbClient(Boolean(params.useServiceRole));

  const { data: acctState } = await supabase
    .from("integration_accounts")
    .select(
      "sync_enabled,import_status,import_date_from,import_date_to,import_next_page,import_total_pages,import_processed_count"
    )
    .eq("id", accountId)
    .maybeSingle();

  if (params.triggerType === "scheduled" && !acctState?.sync_enabled) {
    return {
      status: "skipped",
      reason: "scheduled_sync_paused",
      recordsFetched: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsCancelled: 0,
      unmappedCount: 0,
      eventsProcessed: 0,
      staleEventsRecovered: 0,
      importStatus: (acctState?.import_status as SyncRunSummary["importStatus"]) ?? "idle",
      nextPage: Number(acctState?.import_next_page ?? 1),
      totalPages:
        typeof acctState?.import_total_pages === "number"
          ? acctState.import_total_pages
          : null,
      durationMs: Date.now() - startedMs,
    };
  }

  const lockToken = await acquireSyncLock(supabase, accountId);
  if (!lockToken) {
    return {
      status: "skipped",
      reason: "sync_already_running",
      recordsFetched: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsCancelled: 0,
      unmappedCount: 0,
      eventsProcessed: 0,
      staleEventsRecovered: 0,
      importStatus: (acctState?.import_status as SyncRunSummary["importStatus"]) ?? "idle",
      nextPage: Number(acctState?.import_next_page ?? 1),
      totalPages:
        typeof acctState?.import_total_pages === "number"
          ? acctState.import_total_pages
          : null,
      durationMs: Date.now() - startedMs,
    };
  }

  // Determine whether to start a fresh bounded initial import or resume pending work
  const storedStatus = String(acctState?.import_status ?? "idle") as SyncRunSummary["importStatus"];
  const resumingExisting =
    params.triggerType !== "initial" &&
    (storedStatus === "in_progress" || storedStatus === "partial_failure");

  const effectiveDateFrom = resumingExisting
    ? ((acctState?.import_date_from as string | null) ?? undefined)
    : params.dateFrom;
  const effectiveDateTo = resumingExisting
    ? ((acctState?.import_date_to as string | null) ?? undefined)
    : params.dateTo;

  let page = resumingExisting ? Math.max(1, Number(acctState?.import_next_page ?? 1)) : 1;
  let totalPages: number | null = resumingExisting
    ? typeof acctState?.import_total_pages === "number"
      ? acctState.import_total_pages
      : null
    : null;
  let cumulativeProcessed = resumingExisting
    ? Number(acctState?.import_processed_count ?? 0)
    : 0;
  let importStatus: SyncRunSummary["importStatus"] = "in_progress";

  if (params.triggerType === "initial" || !resumingExisting) {
    await supabase
      .from("integration_accounts")
      .update({
        import_status: "in_progress",
        import_date_from: effectiveDateFrom ?? null,
        import_date_to: effectiveDateTo ?? null,
        import_next_page: 1,
        import_total_pages: null,
        import_processed_count: 0,
        import_started_at: new Date().toISOString(),
        import_completed_at: null,
      })
      .eq("id", accountId)
      .eq("sync_lock_token", lockToken);
  }

  const { data: runRow } = await supabase
    .from("sync_runs")
    .insert({
      integration_account_id: accountId,
      trigger_type: params.triggerType,
      status: "running",
      triggered_by: params.triggeredBy ?? null,
      date_from: effectiveDateFrom ?? null,
      date_to: effectiveDateTo ?? null,
    })
    .select("id")
    .single();

  await supabase
    .from("integration_accounts")
    .update({ last_sync_attempted_at: new Date().toISOString() })
    .eq("id", accountId)
    .eq("sync_lock_token", lockToken);

  const runId = runRow ? String(runRow.id) : undefined;
  let recordsFetched = 0;
  let recordsCreated = 0;
  let recordsUpdated = 0;
  let recordsCancelled = 0;
  let unmappedCount = 0;
  let eventsProcessed = 0;
  let staleEventsRecovered = 0;
  let finalStatus: "succeeded" | "partial" | "failed" = "succeeded";
  let errorMessage: string | undefined;

  try {
    const client = new SmoobuClient();
    const mappings = await loadActiveMappings(supabase, accountId);

    const queueOutcome = await processWebhookEventsQueue(
      supabase,
      client,
      accountId,
      mappings
    );
    eventsProcessed = queueOutcome.processedCount;
    staleEventsRecovered = queueOutcome.staleRecovered;

    let pagesProcessedThisRun = 0;
    let resolvedTotalPages = totalPages ?? 1;

    while (page <= resolvedTotalPages && pagesProcessedThisRun < MAX_PAGES_PER_RUN) {
      const res = await client.listReservations({
        page,
        pageSize: 50,
        arrivalFrom: effectiveDateFrom,
        arrivalTo: effectiveDateTo,
        showCancellation: true,
        excludeBlocked: false,
        includePriceElements: true,
      });

      resolvedTotalPages = Math.max(1, res.pageCount);
      totalPages = resolvedTotalPages;
      recordsFetched += res.bookings.length;
      cumulativeProcessed += res.bookings.length;

      for (const raw of res.bookings) {
        const normalized = normalizeSmoobuReservation(raw);
        if (!normalized) {
          finalStatus = "partial";
          continue;
        }
        const outcome = await upsertNormalizedReservation(
          supabase,
          accountId,
          normalized,
          mappings
        );
        if (outcome === "created") recordsCreated += 1;
        else if (outcome === "updated") recordsUpdated += 1;
        else if (outcome === "cancelled") recordsCancelled += 1;

        if (!normalized.externalAccommodationId || !mappings.has(normalized.externalAccommodationId)) {
          unmappedCount += 1;
        }
      }

      page += 1;
      pagesProcessedThisRun += 1;

      // Checkpoint progress after every page & renew fencing lease
      await supabase
        .from("integration_accounts")
        .update({
          import_next_page: page,
          import_total_pages: totalPages,
          import_processed_count: cumulativeProcessed,
        })
        .eq("id", accountId)
        .eq("sync_lock_token", lockToken);

      if (page <= resolvedTotalPages && pagesProcessedThisRun < MAX_PAGES_PER_RUN) {
        const stillOwner = await renewSyncLock(supabase, accountId, lockToken);
        if (!stillOwner) {
          finalStatus = "partial";
          importStatus = "partial_failure";
          errorMessage = "Sync lock lease lost before import completed.";
          break;
        }
      }
    }

    const morePagesRemaining = page <= resolvedTotalPages;
    if (errorMessage) {
      finalStatus = "partial";
      importStatus = "partial_failure";
    } else if (morePagesRemaining) {
      finalStatus = "partial";
      importStatus = "in_progress";
    } else {
      importStatus = "completed";
    }

    const nowIso = new Date().toISOString();
    await supabase
      .from("integration_accounts")
      .update({
        import_status: importStatus,
        import_next_page: morePagesRemaining ? page : 1,
        import_total_pages: totalPages,
        import_processed_count: cumulativeProcessed,
        ...(importStatus === "completed" ? { import_completed_at: nowIso } : {}),
        last_sync_at: nowIso,
        last_sync_succeeded_at: nowIso,
        last_sync_status: finalStatus,
        last_error: errorMessage ?? null,
      })
      .eq("id", accountId)
      .eq("sync_lock_token", lockToken);
  } catch (err) {
    finalStatus = "failed";
    importStatus = "partial_failure";
    errorMessage =
      err instanceof SmoobuApiError
        ? err.message
        : err instanceof Error
          ? err.message.slice(0, 300)
          : "Synchronization failed.";
    await supabase
      .from("integration_accounts")
      .update({
        import_status: "partial_failure",
        import_next_page: page,
        import_total_pages: totalPages,
        import_processed_count: cumulativeProcessed,
        last_sync_failed_at: new Date().toISOString(),
        last_sync_status: "failed",
        last_error: errorMessage,
      })
      .eq("id", accountId)
      .eq("sync_lock_token", lockToken);
  } finally {
    const durationMs = Date.now() - startedMs;
    if (runId) {
      await supabase
        .from("sync_runs")
        .update({
          status: finalStatus,
          records_fetched: recordsFetched,
          records_created: recordsCreated,
          records_updated: recordsUpdated,
          records_cancelled: recordsCancelled,
          unmapped_count: unmappedCount,
          error_message: errorMessage ?? null,
          duration_ms: durationMs,
          finished_at: new Date().toISOString(),
        })
        .eq("id", runId);
    }
    await releaseSyncLock(supabase, accountId, lockToken);
  }

  return {
    status: finalStatus,
    runId,
    recordsFetched,
    recordsCreated,
    recordsUpdated,
    recordsCancelled,
    unmappedCount,
    eventsProcessed,
    staleEventsRecovered,
    importStatus,
    nextPage: page,
    totalPages,
    durationMs: Date.now() - startedMs,
    errorMessage,
  };
}

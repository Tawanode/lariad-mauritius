import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DEFAULT_SMOOBU_ACCOUNT_ID } from "@/lib/integrations/smoobu/config";
import {
  computeReservationMetrics,
  getPropertyTodayIso,
  type NormalizedReservationStatus,
  type SourceClassification,
} from "@/lib/integrations/smoobu/reservation-normalizer";
import type {
  AdminReservationDetail,
  AdminReservationListItem,
  AdminReservationMetrics,
  AdminSyncMonitoringData,
} from "./reservations-types";

type AnyRow = Record<string, unknown>;

const RES_LIST_COLUMNS =
  "id,integration_account_id,external_reservation_id,external_reference,external_accommodation_id,property_id,room_category_id,bookable_unit_id,mapping_status,channel_name,source_classification,status,arrival_date,departure_date,nights,adults,children,guest_name,total_price,currency,payment_status,synced_at";

async function loadLookups() {
  const supabase = await createSupabaseServerClient();
  const [propsRes, roomsRes, unitsRes] = await Promise.all([
    supabase.from("properties").select("id,name"),
    supabase.from("room_categories").select("id,name,property_id"),
    supabase.from("bookable_units").select("id,property_id,room_category_id,unit_code,unit_name,is_active"),
  ]);

  return {
    propById: new Map(
      ((propsRes.data ?? []) as unknown as AnyRow[]).map((p) => [
        String(p.id),
        String(p.name),
      ])
    ),
    roomById: new Map(
      ((roomsRes.data ?? []) as unknown as AnyRow[]).map((r) => [
        String(r.id),
        String(r.name),
      ])
    ),
    unitById: new Map(
      ((unitsRes.data ?? []) as unknown as AnyRow[]).map((u) => [
        String(u.id),
        {
          code: String(u.unit_code),
          name: String(u.unit_name),
          propertyId: String(u.property_id),
          roomCategoryId: String(u.room_category_id),
          isActive: Boolean(u.is_active),
        },
      ])
    ),
  };
}

function mapListRow(
  row: AnyRow,
  lookups: Awaited<ReturnType<typeof loadLookups>>
): AdminReservationListItem {
  const pid = (row.property_id as string | null) ?? null;
  const rid = (row.room_category_id as string | null) ?? null;
  const uid = (row.bookable_unit_id as string | null) ?? null;
  const unit = uid ? lookups.unitById.get(uid) : undefined;
  return {
    id: String(row.id),
    integrationAccountId: String(row.integration_account_id),
    externalReservationId: String(row.external_reservation_id),
    externalReference: (row.external_reference as string | null) ?? null,
    externalAccommodationId: (row.external_accommodation_id as string | null) ?? null,
    propertyId: pid,
    propertyName: pid ? lookups.propById.get(pid) ?? null : null,
    roomCategoryId: rid ?? unit?.roomCategoryId ?? null,
    roomCategoryName:
      (rid ? lookups.roomById.get(rid) : null) ??
      (unit ? lookups.roomById.get(unit.roomCategoryId) : null) ??
      null,
    bookableUnitId: uid,
    unitCode: unit?.code ?? null,
    unitName: unit?.name ?? null,
    mappingStatus: String(row.mapping_status ?? "unmapped") as
      | "mapped"
      | "unmapped"
      | "mismatch",
    channelName: (row.channel_name as string | null) ?? null,
    sourceClassification: String(
      row.source_classification ?? "unknown"
    ) as SourceClassification,
    status: String(row.status) as NormalizedReservationStatus,
    arrivalDate: String(row.arrival_date),
    departureDate: String(row.departure_date),
    nights: Number(row.nights ?? 0),
    adults: typeof row.adults === "number" ? row.adults : null,
    children: typeof row.children === "number" ? row.children : null,
    guestName: (row.guest_name as string | null) ?? null,
    totalPrice:
      row.total_price !== null && row.total_price !== undefined
        ? Number(row.total_price)
        : null,
    currency: (row.currency as string | null) ?? null,
    paymentStatus: (row.payment_status as string | null) ?? null,
    syncedAt: String(row.synced_at),
  };
}

export async function listAdminReservations(): Promise<{
  items: AdminReservationListItem[];
  properties: Array<{ id: string; name: string }>;
  rooms: Array<{ id: string; name: string; propertyId: string }>;
  units: Array<{
    id: string;
    propertyId: string;
    roomCategoryId: string;
    unitCode: string;
    unitName: string;
    isActive: boolean;
  }>;
}> {
  const supabase = await createSupabaseServerClient();
  const [res, propsRes, roomsRes, unitsRes] = await Promise.all([
    supabase
      .from("reservations")
      .select(RES_LIST_COLUMNS)
      .order("arrival_date", { ascending: false })
      .limit(500),
    supabase.from("properties").select("id,name").order("name", { ascending: true }),
    supabase.from("room_categories").select("id,name,property_id").order("name", { ascending: true }),
    supabase
      .from("bookable_units")
      .select("id,property_id,room_category_id,unit_code,unit_name,is_active")
      .order("unit_code", { ascending: true }),
  ]);

  const properties = ((propsRes.data ?? []) as unknown as AnyRow[]).map((p) => ({
    id: String(p.id),
    name: String(p.name),
  }));
  const rooms = ((roomsRes.data ?? []) as unknown as AnyRow[]).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    propertyId: String(r.property_id),
  }));
  const units = ((unitsRes.data ?? []) as unknown as AnyRow[]).map((u) => ({
    id: String(u.id),
    propertyId: String(u.property_id),
    roomCategoryId: String(u.room_category_id),
    unitCode: String(u.unit_code),
    unitName: String(u.unit_name),
    isActive: Boolean(u.is_active),
  }));

  const lookups = {
    propById: new Map(properties.map((p) => [p.id, p.name])),
    roomById: new Map(rooms.map((r) => [r.id, r.name])),
    unitById: new Map(
      units.map((u) => [
        u.id,
        {
          code: u.unitCode,
          name: u.unitName,
          propertyId: u.propertyId,
          roomCategoryId: u.roomCategoryId,
          isActive: u.isActive,
        },
      ])
    ),
  };

  const items = ((res.data ?? []) as unknown as AnyRow[]).map((r) =>
    mapListRow(r, lookups)
  );

  return {
    items,
    properties,
    rooms,
    units,
  };
}

export async function getAdminReservationDetail(
  reservationId: string
): Promise<AdminReservationDetail | null> {
  const supabase = await createSupabaseServerClient();
  const [rowRes, notesRes, lookups] = await Promise.all([
    supabase
      .from("reservations")
      .select(
        `${RES_LIST_COLUMNS},arrival_time,departure_time,guest_email,guest_phone,guest_language,special_requests,commission_included,prepayment_amount,external_created_at,external_updated_at,is_deleted_externally`
      )
      .eq("id", reservationId)
      .maybeSingle(),
    supabase
      .from("reservation_notes")
      .select("id,author_id,note,created_at,updated_at")
      .eq("reservation_id", reservationId)
      .order("created_at", { ascending: false }),
    loadLookups(),
  ]);

  if (rowRes.error || !rowRes.data) return null;
  const row = rowRes.data as unknown as AnyRow;
  const base = mapListRow(row, lookups);

  const authorIds = Array.from(
    new Set(
      ((notesRes.data ?? []) as unknown as AnyRow[])
        .map((n) => (n.author_id as string | null) ?? null)
        .filter((x): x is string => Boolean(x))
    )
  );
  const { data: authors } =
    authorIds.length > 0
      ? await supabase.from("admin_users").select("id,email").in("id", authorIds)
      : { data: [] as AnyRow[] };
  const emailById = new Map(
    ((authors ?? []) as unknown as AnyRow[]).map((a) => [
      String(a.id),
      String(a.email),
    ])
  );

  return {
    ...base,
    arrivalTime: (row.arrival_time as string | null) ?? null,
    departureTime: (row.departure_time as string | null) ?? null,
    guestEmail: (row.guest_email as string | null) ?? null,
    guestPhone: (row.guest_phone as string | null) ?? null,
    guestLanguage: (row.guest_language as string | null) ?? null,
    specialRequests: (row.special_requests as string | null) ?? null,
    commissionIncluded:
      row.commission_included !== null && row.commission_included !== undefined
        ? Number(row.commission_included)
        : null,
    prepaymentAmount:
      row.prepayment_amount !== null && row.prepayment_amount !== undefined
        ? Number(row.prepayment_amount)
        : null,
    externalCreatedAt: (row.external_created_at as string | null) ?? null,
    externalUpdatedAt: (row.external_updated_at as string | null) ?? null,
    isDeletedExternally: Boolean(row.is_deleted_externally),
    notes: ((notesRes.data ?? []) as unknown as AnyRow[]).map((n) => {
      const aid = (n.author_id as string | null) ?? null;
      return {
        id: String(n.id),
        authorId: aid,
        authorEmail: aid ? emailById.get(aid) ?? null : null,
        note: String(n.note),
        createdAt: String(n.created_at),
        updatedAt: String(n.updated_at),
      };
    }),
  };
}

export async function listSyncMonitoringData(): Promise<AdminSyncMonitoringData> {
  const supabase = await createSupabaseServerClient();
  const [acctRes, runsRes, evtRes, pendingRes, failedRes] = await Promise.all([
    supabase
      .from("integration_accounts")
      .select(
        "sync_enabled,import_status,import_next_page,import_total_pages,import_processed_count,import_date_from,import_date_to,last_sync_attempted_at,last_sync_succeeded_at,last_sync_failed_at"
      )
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID)
      .maybeSingle(),
    supabase
      .from("sync_runs")
      .select(
        "id,trigger_type,status,records_fetched,records_created,records_updated,records_cancelled,unmapped_count,date_from,date_to,duration_ms,error_message,started_at,finished_at"
      )
      .order("started_at", { ascending: false })
      .limit(20),
    supabase
      .from("webhook_events")
      .select(
        "id,action,external_resource_id,verification_status,processing_status,retry_count,error_message,received_at,processed_at"
      )
      .order("received_at", { ascending: false })
      .limit(25),
    supabase
      .from("webhook_events")
      .select("id", { count: "exact", head: true })
      .in("processing_status", ["received", "pending", "processing", "retry_pending"]),
    supabase
      .from("webhook_events")
      .select("id", { count: "exact", head: true })
      .eq("processing_status", "failed"),
  ]);

  const acct = acctRes.data as unknown as AnyRow | null;
  const rawImportStatus = String(acct?.import_status ?? "idle");
  const importStatus: AdminSyncMonitoringData["importStatus"] =
    rawImportStatus === "in_progress" ||
    rawImportStatus === "completed" ||
    rawImportStatus === "partial_failure"
      ? rawImportStatus
      : "idle";

  return {
    syncEnabled: Boolean(acct?.sync_enabled),
    importStatus,
    importNextPage: Math.max(1, Number(acct?.import_next_page ?? 1)),
    importTotalPages:
      typeof acct?.import_total_pages === "number"
        ? acct.import_total_pages
        : null,
    importProcessedCount: Number(acct?.import_processed_count ?? 0),
    importDateFrom: (acct?.import_date_from as string | null) ?? null,
    importDateTo: (acct?.import_date_to as string | null) ?? null,
    lastSyncAttemptedAt: (acct?.last_sync_attempted_at as string | null) ?? null,
    lastSyncSucceededAt: (acct?.last_sync_succeeded_at as string | null) ?? null,
    lastSyncFailedAt: (acct?.last_sync_failed_at as string | null) ?? null,
    pendingWebhookCount: pendingRes.count ?? 0,
    failedWebhookCount: failedRes.count ?? 0,
    runs: ((runsRes.data ?? []) as unknown as AnyRow[]).map((r) => ({
      id: String(r.id),
      triggerType: String(r.trigger_type),
      status: String(r.status),
      recordsFetched: Number(r.records_fetched ?? 0),
      recordsCreated: Number(r.records_created ?? 0),
      recordsUpdated: Number(r.records_updated ?? 0),
      recordsCancelled: Number(r.records_cancelled ?? 0),
      unmappedCount: Number(r.unmapped_count ?? 0),
      dateFrom: (r.date_from as string | null) ?? null,
      dateTo: (r.date_to as string | null) ?? null,
      durationMs: typeof r.duration_ms === "number" ? r.duration_ms : null,
      errorMessage: (r.error_message as string | null) ?? null,
      startedAt: String(r.started_at),
      finishedAt: (r.finished_at as string | null) ?? null,
    })),
    webhookEvents: ((evtRes.data ?? []) as unknown as AnyRow[]).map((e) => ({
      id: String(e.id),
      action: (e.action as string | null) ?? null,
      externalResourceId: (e.external_resource_id as string | null) ?? null,
      verificationStatus: String(e.verification_status),
      processingStatus: String(e.processing_status),
      retryCount: Number(e.retry_count ?? 0),
      errorMessage: (e.error_message as string | null) ?? null,
      receivedAt: String(e.received_at),
      processedAt: (e.processed_at as string | null) ?? null,
    })),
  };
}

export async function getAdminReservationMetrics(): Promise<AdminReservationMetrics> {
  const supabase = await createSupabaseServerClient();
  const todayTahiti = getPropertyTodayIso("Pacific/Tahiti");

  const [resRows, mapsRes, acctRes] = await Promise.all([
    supabase
      .from("reservations")
      .select(
        "status,arrival_date,departure_date,total_price,currency,source_classification,mapping_status"
      )
      .limit(1000),
    supabase
      .from("external_accommodation_mappings")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true),
    supabase
      .from("integration_accounts")
      .select("last_sync_at,last_sync_status,last_sync_succeeded_at,connection_status,sync_enabled")
      .eq("id", DEFAULT_SMOOBU_ACCOUNT_ID)
      .maybeSingle(),
  ]);

  const rows = ((resRows.data ?? []) as unknown as AnyRow[]).map((r) => ({
    status: String(r.status) as NormalizedReservationStatus,
    arrivalDate: String(r.arrival_date),
    departureDate: String(r.departure_date),
    totalPrice:
      r.total_price !== null && r.total_price !== undefined
        ? Number(r.total_price)
        : null,
    currency: (r.currency as string | null) ?? null,
    sourceClassification: String(
      r.source_classification ?? "unknown"
    ) as SourceClassification,
    mappingStatus: String(r.mapping_status ?? "unmapped") as
      | "mapped"
      | "unmapped"
      | "mismatch",
  }));

  const mappedActiveUnitCount = mapsRes.count ?? 0;
  const computed = computeReservationMetrics(
    rows,
    todayTahiti,
    mappedActiveUnitCount
  );

  return {
    todayTahiti,
    totalActiveCount: computed.confirmedCount,
    ...computed,
    mappedActiveUnitCount,
    lastSyncAt:
      (acctRes.data?.last_sync_succeeded_at as string | null) ??
      (acctRes.data?.last_sync_at as string | null) ??
      null,
    lastSyncStatus: (acctRes.data?.last_sync_status as string | null) ?? null,
    connectionStatus: (acctRes.data?.connection_status as string | null) ?? null,
    syncEnabled: Boolean(acctRes.data?.sync_enabled),
  };
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarRange,
  Download,
  RefreshCw,
  Search,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";
import type { AdminReservationListItem } from "@/lib/admin/reservations-types";
import { reconcileUnmappedReservationsAction } from "@/app/(admin)/admin/reservations/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  Pagination,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

const RES_PAGE_SIZE = 25;
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import {
  CurrencyRateFootnote,
  MonetaryAmount,
} from "@/components/admin/ui/MonetaryAmount";

interface LookupProps {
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
  isSuperAdmin: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  credentialsConfigured: boolean;
}

const SOURCE_LABELS: Record<string, { label: string; cls: string }> = {
  booking_com: {
    label: "Booking.com",
    cls: "bg-[#1D4ED8]/10 text-[#1E3A8A] border-[#1D4ED8]/25",
  },
  direct_website: {
    label: "Direct Website",
    cls: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
  },
  manual: {
    label: "Manual",
    cls: "bg-[#B87D3B]/15 text-[#6B4214] border-[#B87D3B]/35",
  },
  airbnb: {
    label: "Airbnb",
    cls: "bg-[#BE123C]/10 text-[#881337] border-[#BE123C]/25",
  },
  other_channel: {
    label: "Other Channel",
    cls: "bg-[#6D28D9]/10 text-[#4C1D95] border-[#6D28D9]/25",
  },
  unknown: {
    label: "Unknown",
    cls: "bg-[#F8F5EE] text-[#62685F] border-[#D8CBB3]",
  },
};

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  confirmed: {
    label: "Confirmed",
    cls: "bg-[#263E32] text-[#F8F5EE] border-[#263E32]",
  },
  modified: {
    label: "Modified",
    cls: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/30",
  },
  cancelled: {
    label: "Cancelled",
    cls: "bg-[#9E3A2A]/12 text-[#9E3A2A] border-[#9E3A2A]/30",
  },
  blocked: {
    label: "Blocked",
    cls: "bg-[#62685F]/12 text-[#3F443D] border-[#62685F]/30",
  },
  deleted: {
    label: "Deleted",
    cls: "bg-[#9E3A2A]/10 text-[#6F2217] border-[#9E3A2A]/25",
  },
};

function formatDateShort(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return dt.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ReservationsListClient({
  items,
  properties,
  rooms,
  units,
  isSuperAdmin,
  lastSyncAt,
  lastSyncStatus,
  credentialsConfigured,
}: LookupProps) {
  const { pushToast } = useToast();
  const { t } = useAdminLocale();
  const [q, setQ] = useState("");
  const [propertyId, setPropertyId] = useState("");
  const [roomCategoryId, setRoomCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [reconciling, setReconciling] = useState(false);

  const filteredRooms = useMemo(
    () => (propertyId ? rooms.filter((r) => r.propertyId === propertyId) : rooms),
    [rooms, propertyId]
  );

  const filteredUnits = useMemo(
    () =>
      units.filter((u) => {
        if (propertyId && u.propertyId !== propertyId) return false;
        if (roomCategoryId && u.roomCategoryId !== roomCategoryId) return false;
        return true;
      }),
    [units, propertyId, roomCategoryId]
  );

  const filteredItems = useMemo(() => {
    const query = q.trim().toLowerCase();
    return items.filter((item) => {
      if (propertyId && item.propertyId !== propertyId) return false;
      if (roomCategoryId && item.roomCategoryId !== roomCategoryId) return false;
      if (unitId && item.bookableUnitId !== unitId) return false;
      if (channel && item.sourceClassification !== channel) return false;
      if (status && item.status !== status) return false;
      if (dateFrom && item.departureDate < dateFrom) return false;
      if (dateTo && item.arrivalDate > dateTo) return false;
      if (query) {
        const hay = [
          item.externalReservationId,
          item.externalReference,
          item.guestName,
          item.propertyName,
          item.unitCode,
          item.unitName,
          item.channelName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [items, q, propertyId, roomCategoryId, unitId, channel, status, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / RES_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(
    () =>
      filteredItems.slice(
        (safePage - 1) * RES_PAGE_SIZE,
        safePage * RES_PAGE_SIZE
      ),
    [filteredItems, safePage]
  );

  const unmappedCount = useMemo(
    () => items.filter((i) => i.mappingStatus === "unmapped").length,
    [items]
  );

  const exportUrl = useMemo(() => {
    const sp = new URLSearchParams();
    if (q.trim()) sp.set("q", q.trim());
    if (propertyId) sp.set("propertyId", propertyId);
    if (roomCategoryId) sp.set("roomCategoryId", roomCategoryId);
    if (unitId) sp.set("unitId", unitId);
    if (channel) sp.set("channel", channel);
    if (status) sp.set("status", status);
    if (dateFrom) sp.set("dateFrom", dateFrom);
    if (dateTo) sp.set("dateTo", dateTo);
    const qs = sp.toString();
    return qs ? `/api/admin/reservations/export?${qs}` : "/api/admin/reservations/export";
  }, [q, propertyId, roomCategoryId, unitId, channel, status, dateFrom, dateTo]);

  const handleReconcile = async () => {
    setReconciling(true);
    const res = await reconcileUnmappedReservationsAction();
    setReconciling(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Reconciliation failed", description: res.error });
    } else {
      pushToast({
        tone: "success",
        title: `Reconciled ${res.data.reconciledCount} reservation(s)`,
      });
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.reservations.title}
        subtitle={t.reservations.subtitle}
        actions={
          <>
            <Link href="/admin/calendar" className={adminSecondaryBtnClass}>
              <CalendarRange className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.reservations.calendarBtn}</span>
            </Link>
            <a href={exportUrl} className={adminSecondaryBtnClass}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.reservations.exportCsvBtn}</span>
            </a>
            {isSuperAdmin && (
              <Link href="/admin/integrations" className={adminPrimaryBtnClass}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.reservations.syncControlsBtn}</span>
              </Link>
            )}
          </>
        }
      />

      {/* Freshness & Mirror Notice */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="text-[#232923]">
          <span className="font-semibold">{t.reservations.sourceOfTruthTitle}</span>{" "}
          <span className="text-[#62685F]">{t.reservations.sourceOfTruthDesc}</span>
        </div>
        <div className="text-[#62685F] shrink-0">
          {lastSyncAt ? (
            <span>
              Last sync:{" "}
              <strong className="text-[#232923]">
                {new Date(lastSyncAt).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </strong>{" "}
              ({lastSyncStatus ?? "unknown"})
            </span>
          ) : (
            <span>
              {credentialsConfigured
                ? "Awaiting initial reservation sync"
                : "Smoobu API credentials not configured"}
            </span>
          )}
        </div>
      </div>

      {/* Unmapped Alert for Super Admin */}
      {isSuperAdmin && unmappedCount > 0 && (
        <div className="rounded-[6px] border border-[#B87D3B]/40 bg-[#B87D3B]/[0.08] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6B4214]">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                {unmappedCount} unmapped reservation{unmappedCount === 1 ? "" : "s"} awaiting attribution
              </p>
              <p>
                Map the external Smoobu accommodations on the Integrations page, then reconcile to assign property and unit attribution.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={reconciling}
            onClick={handleReconcile}
            className={adminSecondaryBtnClass}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${reconciling ? "animate-spin" : ""}`} aria-hidden="true" />
            <span>{reconciling ? "Reconciling..." : "Reconcile Mappings"}</span>
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative md:col-span-2 xl:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#62685F]"
              aria-hidden="true"
            />
            <input
              id="res-filter-search"
              name="q"
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder={t.reservations.searchPlaceholder}
              aria-label={t.reservations.aria.search}
              className={`${adminInputClass} pl-9`}
            />
          </div>
          <select
            id="res-filter-channel"
            name="channel"
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value);
              setPage(1);
            }}
            aria-label={t.reservations.aria.channel}
            className={adminSelectClass}
          >
            <option value="">{t.reservations.allChannels}</option>
            <option value="booking_com">Booking.com</option>
            <option value="direct_website">Direct Website</option>
            <option value="manual">Direct / Manual</option>
            <option value="airbnb">Airbnb</option>
            <option value="other_channel">Other Channel</option>
            <option value="unknown">Unknown</option>
          </select>
          <select
            id="res-filter-status"
            name="status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label={t.reservations.aria.status}
            className={adminSelectClass}
          >
            <option value="">{t.reservations.allStatuses}</option>
            <option value="confirmed">{t.reservationStatus.confirmed}</option>
            <option value="modified">{t.reservationStatus.modified}</option>
            <option value="cancelled">{t.reservationStatus.cancelled}</option>
            <option value="blocked">{t.reservationStatus.blocked}</option>
            <option value="deleted">{t.reservationStatus.deleted}</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            id="res-filter-property"
            name="propertyId"
            value={propertyId}
            onChange={(e) => {
              setPropertyId(e.target.value);
              setRoomCategoryId("");
              setUnitId("");
              setPage(1);
            }}
            aria-label={t.reservations.aria.property}
            className={adminSelectClass}
          >
            <option value="">{t.reservations.allProperties}</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            id="res-filter-room"
            name="roomCategoryId"
            value={roomCategoryId}
            onChange={(e) => {
              setRoomCategoryId(e.target.value);
              setUnitId("");
              setPage(1);
            }}
            aria-label={t.reservations.aria.room}
            className={adminSelectClass}
          >
            <option value="">{t.reservations.allAccommodations}</option>
            {filteredRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            id="res-filter-unit"
            name="unitId"
            value={unitId}
            onChange={(e) => {
              setUnitId(e.target.value);
              setPage(1);
            }}
            aria-label={t.reservations.aria.unit}
            className={adminSelectClass}
          >
            <option value="">{t.reservations.allUnits}</option>
            {filteredUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {u.unitCode} · {u.unitName}
              </option>
            ))}
          </select>
          <input
            id="res-filter-date-from"
            name="dateFrom"
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label={t.reservations.aria.dateFrom}
            className={adminInputClass}
          />
          <input
            id="res-filter-date-to"
            name="dateTo"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label={t.reservations.aria.dateTo}
            className={adminInputClass}
          />
        </div>
      </div>

      {/* Results Table / Cards */}
      {filteredItems.length === 0 ? (
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-10 text-center space-y-2">
          <CalendarRange className="h-8 w-8 mx-auto text-[#263E32]/40" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#232923]">
            {items.length === 0 ? t.reservations.emptyTitle : t.reservations.emptyFilteredTitle}
          </h2>
          <p className="text-xs text-[#62685F] max-w-md mx-auto">
            {items.length === 0
              ? credentialsConfigured
                ? t.reservations.emptyDescConfigured
                : t.reservations.emptyDescUnconfigured
              : t.reservations.emptyFilteredDesc}
          </p>
        </div>
      ) : (
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden">
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/70 text-[11px] uppercase tracking-[0.06em] text-[#62685F]">
                  <th className="py-3 px-4 font-semibold">{t.reservations.columns.guestRef}</th>
                  <th className="py-3 px-4 font-semibold">{t.reservations.columns.dates}</th>
                  <th className="py-3 px-4 font-semibold">{t.reservations.columns.propertyUnit}</th>
                  <th className="py-3 px-4 font-semibold">{t.reservations.columns.channel}</th>
                  <th className="py-3 px-4 font-semibold">{t.reservations.columns.status}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t.reservations.columns.grossValue}</th>
                  <th className="py-3 px-4 font-semibold text-right">{t.reservations.columns.action}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE]">
                {paginatedItems.map((item) => {
                  const src = SOURCE_LABELS[item.sourceClassification] ?? SOURCE_LABELS.unknown;
                  const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.confirmed;
                  return (
                    <tr key={item.id} className="hover:bg-[#F8F5EE]/40 transition-colors">
                      <td className="py-3 px-4">
                        <Link
                          href={`/admin/reservations/${item.id}`}
                          className="font-semibold text-[#232923] hover:text-[#263E32] hover:underline"
                        >
                          {item.status === "blocked"
                            ? "Blocked Dates"
                            : item.guestName || "Guest Name Not Provided"}
                        </Link>
                        <div className="text-[11px] text-[#62685F]">
                          #{item.externalReservationId}
                          {item.externalReference ? ` · Ref ${item.externalReference}` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#232923]">
                        <div>
                          {formatDateShort(item.arrivalDate)} → {formatDateShort(item.departureDate)}
                        </div>
                        <div className="text-[11px] text-[#62685F]">
                          {item.nights} night{item.nights === 1 ? "" : "s"}
                          {item.adults !== null ? ` · ${item.adults} ad` : ""}
                          {item.children ? `, ${item.children} ch` : ""}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        {item.mappingStatus === "unmapped" ? (
                          <span className="inline-flex items-center gap-1 rounded-[3px] border border-[#B87D3B]/40 bg-[#B87D3B]/10 px-2 py-0.5 text-[10px] font-semibold text-[#6B4214]">
                            Unmapped (Smoobu #{item.externalAccommodationId ?? "?"})
                          </span>
                        ) : (
                          <>
                            <div className="font-medium text-[#232923]">
                              {item.propertyName ?? "—"}
                            </div>
                            <div className="text-[11px] text-[#62685F]">
                              {item.unitCode ? `${item.unitCode} · ${item.unitName}` : item.roomCategoryName ?? "—"}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold ${src.cls}`}>
                          {item.channelName || src.label}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums text-[#232923] whitespace-nowrap">
                        {item.status === "blocked" ? (
                          "—"
                        ) : (
                          <MonetaryAmount
                            amount={item.totalPrice}
                            currency={item.currency}
                          />
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Link
                          href={`/admin/reservations/${item.id}`}
                          className="inline-flex items-center gap-1 text-[#263E32] font-semibold hover:underline"
                        >
                          <span>{t.reservations.view}</span>
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Card Layout */}
          <ul className="divide-y divide-[#F8F5EE] lg:hidden">
            {paginatedItems.map((item) => {
              const src = SOURCE_LABELS[item.sourceClassification] ?? SOURCE_LABELS.unknown;
              const st = STATUS_BADGE[item.status] ?? STATUS_BADGE.confirmed;
              return (
                <li key={item.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/admin/reservations/${item.id}`}
                        className="text-sm font-semibold text-[#232923] hover:underline"
                      >
                        {item.status === "blocked"
                          ? "Blocked Dates"
                          : item.guestName || "Guest Name Not Provided"}
                      </Link>
                      <p className="text-[11px] text-[#62685F]">
                        #{item.externalReservationId}
                        {item.externalReference ? ` · ${item.externalReference}` : ""}
                      </p>
                    </div>
                    <span className={`inline-flex rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold shrink-0 ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#232923]">
                    <span>
                      {formatDateShort(item.arrivalDate)} → {formatDateShort(item.departureDate)} ({item.nights}n)
                    </span>
                    <span className={`inline-flex rounded-[3px] border px-2 py-0.5 text-[10px] font-semibold ${src.cls}`}>
                      {item.channelName || src.label}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-[#62685F]">
                    <span>
                      {item.mappingStatus === "unmapped"
                        ? `Unmapped (#${item.externalAccommodationId ?? "?"})`
                        : `${item.propertyName ?? "—"} · ${item.unitCode ?? "—"}`}
                    </span>
                    <span className="font-semibold text-[#232923] tabular-nums">
                      {item.status === "blocked" ? (
                        "—"
                      ) : (
                        <MonetaryAmount
                          amount={item.totalPrice}
                          currency={item.currency}
                        />
                      )}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="border-t border-[#F8F5EE] px-4 py-2.5 text-[11px] text-[#62685F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span>
              Showing {paginatedItems.length} of {filteredItems.length} matching ({items.length} total)
            </span>
            <CurrencyRateFootnote />
            <span>{t.reservations.readOnlyMirrorFooter}</span>
          </div>
          {totalPages > 1 && (
            <div className="border-t border-[#F8F5EE] px-4 pb-3">
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

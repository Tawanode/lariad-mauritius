"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  List,
  X,
  ExternalLink,
  CalendarRange,
} from "lucide-react";
import type { AdminReservationListItem } from "@/lib/admin/reservations-types";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import {
  CurrencyRateFootnote,
  MonetaryAmount,
} from "@/components/admin/ui/MonetaryAmount";

interface CalendarClientProps {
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
  todayTahiti: string;
  lastSyncAt: string | null;
  lastSyncStatus: string | null;
  credentialsConfigured: boolean;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIsoDate(dt: Date): string {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(iso: string, days: number): string {
  const dt = parseIsoDate(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toIsoDate(dt);
}

function getMonthDays(anchorIso: string): string[] {
  const dt = parseIsoDate(anchorIso);
  const year = dt.getUTCFullYear();
  const month = dt.getUTCMonth();
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const days: string[] = [];
  for (let d = 1; d <= count; d++) {
    days.push(toIsoDate(new Date(Date.UTC(year, month, d))));
  }
  return days;
}

function getWeekDays(anchorIso: string): string[] {
  const dt = parseIsoDate(anchorIso);
  const dow = dt.getUTCDay(); // 0=Sun..6=Sat
  const offset = dow === 0 ? -6 : 1 - dow; // Start Monday
  dt.setUTCDate(dt.getUTCDate() + offset);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    days.push(toIsoDate(dt));
    dt.setUTCDate(dt.getUTCDate() + 1);
  }
  return days;
}

function getBlockColor(item: AdminReservationListItem): string {
  if (item.status === "blocked") {
    return "bg-[#62685F] text-white border-[#4F544C]";
  }
  if (item.status === "cancelled" || item.status === "deleted") {
    return "bg-[#9E3A2A]/15 text-[#6F2217] border-[#9E3A2A]/40 line-through";
  }
  switch (item.sourceClassification) {
    case "booking_com":
      return "bg-[#1D4ED8] text-white border-[#1E40AF]";
    case "direct_website":
      return "bg-[#263E32] text-[#F8F5EE] border-[#1A2B22]";
    case "manual":
      return "bg-[#B87D3B] text-white border-[#8C5B23]";
    case "airbnb":
      return "bg-[#BE123C] text-white border-[#9F1239]";
    default:
      return "bg-[#6D28D9] text-white border-[#5B21B6]";
  }
}

export function CalendarClient({
  items,
  properties,
  rooms,
  units,
  todayTahiti,
  lastSyncAt,
  lastSyncStatus,
  credentialsConfigured,
}: CalendarClientProps) {
  const { t, locale } = useAdminLocale();
  const [view, setView] = useState<"month" | "week">("month");
  const [anchorIso, setAnchorIso] = useState(todayTahiti);
  const [propertyId, setPropertyId] = useState("");
  const [roomCategoryId, setRoomCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [channel, setChannel] = useState("");
  const [status, setStatus] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [selected, setSelected] = useState<AdminReservationListItem | null>(null);

  const visibleDays = useMemo(
    () => (view === "month" ? getMonthDays(anchorIso) : getWeekDays(anchorIso)),
    [view, anchorIso]
  );

  const rangeStart = visibleDays[0];
  const rangeEndExclusive = addDays(visibleDays[visibleDays.length - 1], 1);

  const filteredRooms = useMemo(
    () => (propertyId ? rooms.filter((r) => r.propertyId === propertyId) : rooms),
    [rooms, propertyId]
  );

  const visibleUnits = useMemo(
    () =>
      units.filter((u) => {
        if (propertyId && u.propertyId !== propertyId) return false;
        if (roomCategoryId && u.roomCategoryId !== roomCategoryId) return false;
        if (unitId && u.id !== unitId) return false;
        return true;
      }),
    [units, propertyId, roomCategoryId, unitId]
  );

  const propById = useMemo(
    () => new Map(properties.map((p) => [p.id, p.name])),
    [properties]
  );
  const roomById = useMemo(
    () => new Map(rooms.map((r) => [r.id, r.name])),
    [rooms]
  );

  const filteredReservations = useMemo(() => {
    return items.filter((item) => {
      if (!showCancelled && (item.status === "cancelled" || item.status === "deleted")) {
        return false;
      }
      if (propertyId && item.propertyId !== propertyId) return false;
      if (roomCategoryId && item.roomCategoryId !== roomCategoryId) return false;
      if (unitId && item.bookableUnitId !== unitId) return false;
      if (channel && item.sourceClassification !== channel) return false;
      if (status && item.status !== status) return false;
      // Overlap check: arrival < rangeEndExclusive && departure > rangeStart
      return item.arrivalDate < rangeEndExclusive && item.departureDate > rangeStart;
    });
  }, [
    items,
    showCancelled,
    propertyId,
    roomCategoryId,
    unitId,
    channel,
    status,
    rangeStart,
    rangeEndExclusive,
  ]);

  const unmappedInWindow = useMemo(
    () => filteredReservations.filter((r) => !r.bookableUnitId),
    [filteredReservations]
  );

  const handleStep = (dir: -1 | 1) => {
    const dt = parseIsoDate(anchorIso);
    if (view === "month") {
      dt.setUTCDate(1);
      dt.setUTCMonth(dt.getUTCMonth() + dir);
    } else {
      dt.setUTCDate(dt.getUTCDate() + dir * 7);
    }
    setAnchorIso(toIsoDate(dt));
  };

  const rangeLabel = useMemo(() => {
    const intlLocale = locale === "fr" ? "fr-FR" : "en-GB";
    if (view === "month") {
      return parseIsoDate(anchorIso).toLocaleDateString(intlLocale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
    }
    const first = parseIsoDate(visibleDays[0]).toLocaleDateString(intlLocale, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    const last = parseIsoDate(visibleDays[visibleDays.length - 1]).toLocaleDateString(
      intlLocale,
      { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }
    );
    return `${first} – ${last}`;
  }, [view, anchorIso, visibleDays, locale]);

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.calendar.title}
        subtitle={`Pacific/Tahiti (${todayTahiti})`}
        actions={
          <Link href="/admin/reservations" className={adminSecondaryBtnClass}>
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.calendar.listView}</span>
          </Link>
        }
      />

      {/* Freshness Banner */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#62685F]">
        <span>
          <strong className="text-[#232923]">{t.calendar.mirrorNote}</strong>
        </span>
        <span>
          {lastSyncAt
            ? `Last sync: ${new Date(lastSyncAt).toLocaleString("en-GB", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })} (${lastSyncStatus ?? "unknown"})`
            : credentialsConfigured
              ? t.calendar.awaitingInitialSyncShort
              : t.calendar.smoobuNotConfiguredShort}
        </span>
      </div>

      {/* Controls */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous period"
              className="rounded-[4px] border border-[#D8CBB3] bg-white p-2 text-[#232923] hover:bg-[#F8F5EE]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[150px] text-center text-sm font-semibold text-[#232923]">
              {rangeLabel}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next period"
              className="rounded-[4px] border border-[#D8CBB3] bg-white p-2 text-[#232923] hover:bg-[#F8F5EE]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorIso(todayTahiti)}
              className={adminSecondaryBtnClass}
            >
              {t.calendar.today}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[4px] border border-[#D8CBB3] overflow-hidden text-xs">
              <button
                type="button"
                onClick={() => setView("month")}
                className={`px-3 py-1.5 font-semibold ${
                  view === "month"
                    ? "bg-[#263E32] text-[#F8F5EE]"
                    : "bg-white text-[#232923] hover:bg-[#F8F5EE]"
                }`}
              >
                {t.calendar.month}
              </button>
              <button
                type="button"
                onClick={() => setView("week")}
                className={`px-3 py-1.5 font-semibold ${
                  view === "week"
                    ? "bg-[#263E32] text-[#F8F5EE]"
                    : "bg-white text-[#232923] hover:bg-[#F8F5EE]"
                }`}
              >
                {t.calendar.week}
              </button>
            </div>
            <label
              htmlFor="calendar-filter-show-cancelled"
              className="inline-flex items-center gap-1.5 text-xs text-[#62685F] cursor-pointer"
            >
              <input
                id="calendar-filter-show-cancelled"
                name="showCancelled"
                type="checkbox"
                checked={showCancelled}
                onChange={(e) => setShowCancelled(e.target.checked)}
              />
              <span>{t.calendar.showCancelled}</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <select
            id="calendar-filter-property"
            name="propertyId"
            value={propertyId}
            onChange={(e) => {
              setPropertyId(e.target.value);
              setRoomCategoryId("");
              setUnitId("");
            }}
            aria-label={t.calendar.aria.property}
            className={adminSelectClass}
          >
            <option value="">{t.calendar.allProperties}</option>
            {properties.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            id="calendar-filter-room"
            name="roomCategoryId"
            value={roomCategoryId}
            onChange={(e) => {
              setRoomCategoryId(e.target.value);
              setUnitId("");
            }}
            aria-label={t.calendar.aria.room}
            className={adminSelectClass}
          >
            <option value="">{t.calendar.allAccommodations}</option>
            {filteredRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            id="calendar-filter-unit"
            name="unitId"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            aria-label={t.calendar.aria.unit}
            className={adminSelectClass}
          >
            <option value="">{t.calendar.allUnits}</option>
            {units
              .filter(
                (u) =>
                  (!propertyId || u.propertyId === propertyId) &&
                  (!roomCategoryId || u.roomCategoryId === roomCategoryId)
              )
              .map((u) => (
                <option key={u.id} value={u.id}>
                  {u.unitCode} · {u.unitName}
                </option>
              ))}
          </select>
          <select
            id="calendar-filter-channel"
            name="channel"
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            aria-label={t.calendar.aria.channel}
            className={adminSelectClass}
          >
            <option value="">{t.calendar.allChannels}</option>
            <option value="booking_com">Booking.com</option>
            <option value="direct_website">Direct Website</option>
            <option value="manual">Direct / Manual</option>
            <option value="airbnb">Airbnb</option>
            <option value="other_channel">Other Channel</option>
          </select>
          <select
            id="calendar-filter-status"
            name="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label={t.calendar.aria.status}
            className={adminSelectClass}
          >
            <option value="">{t.calendar.allStatuses}</option>
            <option value="confirmed">{t.reservationStatus.confirmed}</option>
            <option value="modified">{t.reservationStatus.modified}</option>
            <option value="blocked">{t.reservationStatus.blocked}</option>
            <option value="cancelled">{t.reservationStatus.cancelled}</option>
          </select>
        </div>

        {/* Channel Color Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#62685F] pt-1">
          {[
            { label: t.calendar.legend.bookingCom, cls: "bg-[#1D4ED8]" },
            { label: t.calendar.legend.directWebsite, cls: "bg-[#263E32]" },
            { label: t.calendar.legend.manual, cls: "bg-[#B87D3B]" },
            { label: t.calendar.legend.otherChannel, cls: "bg-[#6D28D9]" },
            { label: t.calendar.legend.blocked, cls: "bg-[#62685F]" },
          ].map((l) => (
            <span key={l.label} className="inline-flex items-center gap-1.5">
              <span className={`h-2.5 w-2.5 rounded-[2px] ${l.cls}`} aria-hidden="true" />
              <span>{l.label}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Empty state if no units exist */}
      {visibleUnits.length === 0 ? (
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-10 text-center space-y-2">
          <CalendarRange className="h-8 w-8 mx-auto text-[#263E32]/40" aria-hidden="true" />
          <h2 className="text-base font-semibold text-[#232923]">
            {t.calendar.emptyTitle}
          </h2>
          <p className="text-xs text-[#62685F] max-w-md mx-auto">
            {t.calendar.emptyDesc}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop / Tablet Grid Timeline */}
          <div className="hidden md:block rounded-[6px] border border-[#E6D4B7] bg-white overflow-x-auto">
            <div className="min-w-[820px]">
              {/* Header row */}
              <div
                className="grid border-b border-[#E6D4B7] bg-[#F8F5EE]/70 text-[10px] font-semibold text-[#62685F]"
                style={{
                  gridTemplateColumns: `200px repeat(${visibleDays.length}, minmax(24px, 1fr))`,
                }}
              >
                <div className="p-2.5 border-r border-[#E6D4B7] sticky left-0 bg-[#F8F5EE] z-10">
                  {t.calendar.unitHeader}
                </div>
                {visibleDays.map((day) => {
                  const dt = parseIsoDate(day);
                  const isToday = day === todayTahiti;
                  return (
                    <div
                      key={day}
                      className={`py-2 text-center border-r border-[#F8F5EE] last:border-r-0 ${
                        isToday ? "bg-[#263E32] text-[#F8F5EE]" : ""
                      }`}
                    >
                      <div>
                        {dt.toLocaleDateString("en-GB", {
                          weekday: view === "week" ? "short" : "narrow",
                          timeZone: "UTC",
                        })}
                      </div>
                      <div className="tabular-nums">{dt.getUTCDate()}</div>
                    </div>
                  );
                })}
              </div>

              {/* Unit rows */}
              {visibleUnits.map((unit) => {
                const unitBookings = filteredReservations.filter(
                  (r) => r.bookableUnitId === unit.id
                );
                return (
                  <div
                    key={unit.id}
                    className="grid border-b border-[#F8F5EE] last:border-b-0 relative"
                    style={{
                      gridTemplateColumns: `200px repeat(${visibleDays.length}, minmax(24px, 1fr))`,
                      minHeight: "52px",
                    }}
                  >
                    <div className="p-2.5 border-r border-[#E6D4B7] bg-white sticky left-0 z-10 flex flex-col justify-center">
                      <span className="text-xs font-semibold text-[#232923] truncate">
                        {unit.unitCode} · {unit.unitName}
                      </span>
                      <span className="text-[10px] text-[#62685F] truncate">
                        {propById.get(unit.propertyId) ?? ""} ·{" "}
                        {roomById.get(unit.roomCategoryId) ?? ""}
                      </span>
                    </div>

                    {/* Grid background cells */}
                    {visibleDays.map((day) => (
                      <div
                        key={day}
                        className={`border-r border-[#F8F5EE] last:border-r-0 ${
                          day === todayTahiti ? "bg-[#E6D4B7]/20" : ""
                        }`}
                      />
                    ))}

                    {/* Overlay booking bars */}
                    <div
                      className="pointer-events-none absolute inset-y-1.5 right-0 grid items-center gap-y-0.5"
                      style={{
                        left: "200px",
                        gridTemplateColumns: `repeat(${visibleDays.length}, minmax(24px, 1fr))`,
                      }}
                    >
                      {unitBookings.map((b) => {
                        const startIdx = Math.max(
                          0,
                          visibleDays.findIndex((d) => d >= b.arrivalDate)
                        );
                        const endExclusiveIdx = visibleDays.findIndex(
                          (d) => d >= b.departureDate
                        );
                        const spanEnd =
                          endExclusiveIdx === -1 ? visibleDays.length : endExclusiveIdx;
                        const spanLen = Math.max(1, spanEnd - startIdx);
                        if (startIdx >= visibleDays.length) return null;

                        return (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelected(b)}
                            style={{
                              gridColumn: `${startIdx + 1} / span ${spanLen}`,
                              gridRow: 1,
                            }}
                            title={`${b.guestName || "Blocked"} (${b.arrivalDate} → ${b.departureDate})`}
                            className={`pointer-events-auto h-7 mx-0.5 px-2 rounded-[3px] border text-[11px] font-medium truncate text-left hover:opacity-90 transition-opacity ${getBlockColor(b)}`}
                          >
                            {b.status === "blocked"
                              ? "Blocked"
                              : b.guestName || `#${b.externalReservationId}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mobile Agenda / Timeline Fallback */}
          <div className="md:hidden space-y-2.5">
            {filteredReservations.length === 0 ? (
              <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 text-center text-xs text-[#62685F]">
                {t.calendar.mobileEmpty}
              </div>
            ) : (
              filteredReservations.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelected(b)}
                  className="w-full text-left rounded-[6px] border border-[#E6D4B7] bg-white p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#232923] truncate">
                      {b.status === "blocked"
                        ? "Blocked Dates"
                        : b.guestName || `#${b.externalReservationId}`}
                    </span>
                    <span
                      className={`shrink-0 rounded-[3px] border px-1.5 py-0.5 text-[10px] font-semibold ${getBlockColor(b)}`}
                    >
                      {b.channelName || b.sourceClassification}
                    </span>
                  </div>
                  <p className="text-xs text-[#232923]">
                    {b.arrivalDate} → {b.departureDate} ({b.nights}n)
                  </p>
                  <p className="text-[11px] text-[#62685F]">
                    {b.unitCode ? `${b.unitCode} · ${b.unitName}` : "Unmapped"} · {b.status}
                  </p>
                </button>
              ))
            )}
          </div>
        </>
      )}

      {/* Unmapped items note */}
      {unmappedInWindow.length > 0 && (
        <div className="rounded-[6px] border border-[#B87D3B]/35 bg-[#B87D3B]/[0.06] px-4 py-3 text-xs text-[#6B4214]">
          {unmappedInWindow.length} reservation{unmappedInWindow.length === 1 ? "" : "s"} in this
          date range {unmappedInWindow.length === 1 ? "is" : "are"} not yet mapped to a bookable
          unit and cannot appear on a unit row. Review them in{" "}
          <Link href="/admin/reservations" className="font-semibold underline">
            Reservations
          </Link>
          .
        </div>
      )}

      {/* Detail Drawer / Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Reservation quick details"
        >
          <div className="w-full max-w-md rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-4 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[#232923]">
                  {selected.status === "blocked"
                    ? "Blocked Dates"
                    : selected.guestName || `Reservation #${selected.externalReservationId}`}
                </h2>
                <p className="text-xs text-[#62685F]">
                  #{selected.externalReservationId}
                  {selected.externalReference ? ` · Ref ${selected.externalReference}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close reservation details"
                className="p-1 rounded hover:bg-[#F8F5EE]"
              >
                <X className="h-4 w-4 text-[#62685F]" />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#62685F]">Arrival</dt>
                <dd className="font-semibold text-[#232923]">{selected.arrivalDate}</dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Departure</dt>
                <dd className="font-semibold text-[#232923]">{selected.departureDate}</dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Unit</dt>
                <dd className="font-semibold text-[#232923]">
                  {selected.unitCode ? `${selected.unitCode} · ${selected.unitName}` : "Unmapped"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Channel</dt>
                <dd className="font-semibold text-[#232923]">
                  {selected.channelName || selected.sourceClassification}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Status</dt>
                <dd className="font-semibold text-[#232923] capitalize">{selected.status}</dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Nights</dt>
                <dd className="font-semibold text-[#232923]">{selected.nights}</dd>
              </div>
              {selected.status !== "blocked" && (
                <div className="col-span-2 pt-2 border-t border-[#F8F5EE]">
                  <dt className="text-[#62685F]">{t.currency.grossValueLabel}</dt>
                  <dd className="font-semibold text-[#232923]">
                    <MonetaryAmount
                      amount={selected.totalPrice}
                      currency={selected.currency}
                      showOriginalInline
                    />
                  </dd>
                  <CurrencyRateFootnote />
                </div>
              )}
            </dl>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#F8F5EE]">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className={adminSecondaryBtnClass}
              >
                {t.calendar.close}
              </button>
              <Link
                href={`/admin/reservations/${selected.id}`}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#263E32] px-3.5 py-2 text-xs font-semibold text-[#F8F5EE] hover:bg-[#1E3127]"
              >
                <span>{t.calendar.openFullDetails}</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

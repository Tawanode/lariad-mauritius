"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Info, Send } from "lucide-react";
import type { AdminReservationDetail } from "@/lib/admin/reservations-types";
import { addReservationNoteAction } from "@/app/(admin)/admin/reservations/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import {
  CurrencyRateFootnote,
  MonetaryAmount,
} from "@/components/admin/ui/MonetaryAmount";

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ReservationDetailClient({
  detail,
  canAddNotes,
}: {
  detail: AdminReservationDetail;
  canAddNotes: boolean;
}) {
  const { pushToast } = useToast();
  const { t } = useAdminLocale();
  const [noteText, setNoteText] = useState("");
  const [saving, setSaving] = useState(false);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSaving(true);
    const res = await addReservationNoteAction({
      reservationId: detail.id,
      note: noteText.trim(),
    });
    setSaving(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not save note", description: res.error });
      return;
    }
    setNoteText("");
    pushToast({ tone: "success", title: "Internal note saved" });
      };

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          detail.status === "blocked"
            ? `Blocked Dates #${detail.externalReservationId}`
            : detail.guestName || `Reservation #${detail.externalReservationId}`
        }
        subtitle={`${detail.arrivalDate} → ${detail.departureDate} · ${detail.nights} night${detail.nights === 1 ? "" : "s"} · ${detail.channelName ?? detail.sourceClassification}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://login.smoobu.com/en/bookings"
              target="_blank"
              rel="noopener noreferrer"
              className={adminSecondaryBtnClass}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Manage in Smoobu</span>
            </a>
            <Link href="/admin/reservations" className={adminSecondaryBtnClass}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.reservations.detail.backToAll}</span>
            </Link>
          </div>
        }
      />

      {/* Read-only mirror banner */}
      <div className="rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE] px-4 py-3 flex items-start gap-2.5 text-xs text-[#232923]">
        <Info className="h-4 w-4 text-[#263E32] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          <strong>{t.reservations.detail.mirrorBannerTitle}</strong>{" "}
          {t.reservations.detail.mirrorBannerDesc}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          {/* Summary */}
          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.summary}</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="text-[#62685F]">Status</dt>
                <dd className="font-semibold text-[#232923] capitalize mt-0.5">
                  {detail.status}
                  {detail.isDeletedExternally ? " (Deleted in Smoobu)" : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">External Reservation ID</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  #{detail.externalReservationId}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Channel Reference</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.externalReference ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Source</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.channelName ?? detail.sourceClassification}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Mapping Status</dt>
                <dd className="font-semibold text-[#232923] capitalize mt-0.5">
                  {detail.mappingStatus}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Smoobu Accommodation ID</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.externalAccommodationId ?? "—"}
                </dd>
              </div>
            </dl>
          </section>

          {/* Stay & Attribution */}
          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.stayAttribution}</h2>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <dt className="text-[#62685F]">Property</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.propertyName ?? "Unmapped"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Accommodation Category</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.roomCategoryName ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Bookable Unit</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.unitCode ? `${detail.unitCode} · ${detail.unitName}` : "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Arrival</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.arrivalDate}
                  {detail.arrivalTime ? ` (${detail.arrivalTime})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Departure</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.departureDate}
                  {detail.departureTime ? ` (${detail.departureTime})` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[#62685F]">Guests</dt>
                <dd className="font-semibold text-[#232923] mt-0.5">
                  {detail.adults ?? 0} adults, {detail.children ?? 0} children
                </dd>
              </div>
            </dl>
          </section>

          {/* Guest Information */}
          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.guestInfo}</h2>
            {detail.status === "blocked" ? (
              <p className="text-xs text-[#62685F]">Blocked date entry — no guest associated.</p>
            ) : (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <dt className="text-[#62685F]">Guest Name</dt>
                  <dd className="font-semibold text-[#232923] mt-0.5">
                    {detail.guestName ?? "Not provided by channel"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#62685F]">Language</dt>
                  <dd className="font-semibold text-[#232923] mt-0.5">
                    {detail.guestLanguage ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#62685F]">Email</dt>
                  <dd className="font-semibold text-[#232923] mt-0.5 break-all">
                    {detail.guestEmail ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#62685F]">Phone</dt>
                  <dd className="font-semibold text-[#232923] mt-0.5">
                    {detail.guestPhone ?? "—"}
                  </dd>
                </div>
                {detail.specialRequests && (
                  <div className="sm:col-span-2">
                    <dt className="text-[#62685F]">Special Requests / Guest Notice</dt>
                    <dd className="mt-1 rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/60 p-3 text-[#232923] whitespace-pre-wrap">
                      {detail.specialRequests}
                    </dd>
                  </div>
                )}
              </dl>
            )}
          </section>

          {/* Internal Staff Notes */}
          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.internalNotes}</h2>
              <p className="text-[11px] text-[#62685F]">
                {t.reservations.detail.internalNotesDesc}
              </p>
            </div>

            {canAddNotes && (
              <form onSubmit={handleAddNote} className="space-y-2.5">
                <label htmlFor="reservation-internal-note" className="sr-only">
                  Add internal note
                </label>
                <textarea
                  id="reservation-internal-note"
                  rows={3}
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder={t.reservations.detail.addNotePlaceholder}
                  className={adminTextareaClass}
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving || !noteText.trim()}
                    className={adminPrimaryBtnClass}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{saving ? "..." : t.reservations.detail.addNoteBtn}</span>
                  </button>
                </div>
              </form>
            )}

            {detail.notes.length === 0 ? (
              <p className="text-xs text-[#62685F]">{t.reservations.detail.noNotes}</p>
            ) : (
              <ul className="divide-y divide-[#F8F5EE]">
                {detail.notes.map((n) => (
                  <li key={n.id} className="py-3 space-y-1 text-xs">
                    <p className="text-[#232923] whitespace-pre-wrap">{n.note}</p>
                    <p className="text-[11px] text-[#62685F]">
                      {n.authorEmail ?? "Staff member"} · {formatDateTime(n.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Sidebar: Financials & Sync Info */}
        <div className="space-y-5">
          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.financialSummary}</h2>
              <p className="text-[11px] text-[#62685F]">
                {t.reservations.detail.financialDisclaimer}
              </p>
            </div>
            <dl className="space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-[#62685F]">{t.reservations.detail.grossBookedValue}</dt>
                <dd className="font-semibold text-[#232923] tabular-nums text-right">
                  <MonetaryAmount
                    amount={detail.totalPrice}
                    currency={detail.currency}
                    showOriginalInline
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#62685F]">{t.reservations.detail.prepayment}</dt>
                <dd className="font-medium text-[#232923] tabular-nums text-right">
                  <MonetaryAmount
                    amount={detail.prepaymentAmount}
                    currency={detail.currency}
                    showOriginalInline
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#62685F]">{t.reservations.detail.commission}</dt>
                <dd className="font-medium text-[#232923] tabular-nums text-right">
                  <MonetaryAmount
                    amount={detail.commissionIncluded}
                    currency={detail.currency}
                    showOriginalInline
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#F8F5EE] pt-2">
                <dt className="text-[#62685F]">{t.reservations.detail.paymentStatus}</dt>
                <dd className="font-medium text-[#232923]">
                  {detail.paymentStatus ?? "Not reported"}
                </dd>
              </div>
            </dl>
            <CurrencyRateFootnote />
          </section>

          <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-2.5 text-xs">
            <h2 className="text-sm font-semibold text-[#232923]">{t.reservations.detail.syncMetadata}</h2>
            <div className="flex justify-between gap-2">
              <span className="text-[#62685F]">{t.reservations.detail.lastSynced}</span>
              <span className="text-[#232923]">{formatDateTime(detail.syncedAt)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#62685F]">{t.reservations.detail.externalCreated}</span>
              <span className="text-[#232923]">{formatDateTime(detail.externalCreatedAt)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#62685F]">{t.reservations.detail.externalModified}</span>
              <span className="text-[#232923]">{formatDateTime(detail.externalUpdatedAt)}</span>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

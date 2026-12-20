"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, ExternalLink } from "lucide-react";
import type { AdminEnquiryRow } from "@/lib/admin/phase3b-types";
import { updateEnquiryAction } from "@/app/(admin)/admin/enquiries/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  FormField,
  FormSection,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

export function EnquiryDetailClient({
  enquiry,
  canEdit,
}: {
  enquiry: AdminEnquiryRow;
  canEdit: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [status, setStatus] = useState(enquiry.status);
  const [notes, setNotes] = useState(enquiry.internalNotes ?? "");
  const [busy, setBusy] = useState(false);

  const phoneDigits = enquiry.phone?.replace(/\D/g, "") ?? "";

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Enquiries", href: "/admin/enquiries" },
          { label: enquiry.fullName },
        ]}
        title={enquiry.fullName}
        subtitle={`Received ${new Date(enquiry.createdAt).toLocaleString("en-GB")} · Source: ${enquiry.channel}`}
        actions={
          <>
            {phoneDigits.length >= 6 && (
              <a
                href={`https://wa.me/${phoneDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className={adminSecondaryBtnClass}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open WhatsApp</span>
              </a>
            )}
            {enquiry.email && (
              <a href={`mailto:${enquiry.email}`} className={adminSecondaryBtnClass}>
                <span>Email Guest</span>
              </a>
            )}
          </>
        }
      />

      <FormSection title="Enquiry Details">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div><dt className="font-semibold text-[#62685F]">Property</dt><dd className="text-[#232923] mt-0.5">{enquiry.propertyName || "General"}</dd></div>
          <div><dt className="font-semibold text-[#62685F]">Room Category</dt><dd className="text-[#232923] mt-0.5">{enquiry.roomCategoryName || "—"}</dd></div>
          <div><dt className="font-semibold text-[#62685F]">Dates</dt><dd className="text-[#232923] mt-0.5">{enquiry.checkIn && enquiry.checkOut ? `${enquiry.checkIn} → ${enquiry.checkOut}` : "Flexible"}</dd></div>
          <div><dt className="font-semibold text-[#62685F]">Guests</dt><dd className="text-[#232923] mt-0.5">{enquiry.adults ?? 0} adults, {enquiry.children ?? 0} children</dd></div>
          <div><dt className="font-semibold text-[#62685F]">Email</dt><dd className="text-[#232923] mt-0.5">{enquiry.email || "—"}</dd></div>
          <div><dt className="font-semibold text-[#62685F]">Phone</dt><dd className="text-[#232923] mt-0.5">{enquiry.phone || "—"}</dd></div>
        </dl>
        {enquiry.message && (
          <div className="pt-3 border-t border-[#F8F5EE]">
            <p className="text-xs font-semibold text-[#62685F] mb-1">Guest Message</p>
            <p className="text-sm text-[#232923] whitespace-pre-line">{enquiry.message}</p>
          </div>
        )}
      </FormSection>

      <FormSection title="Manual Staff Status & Internal Notes">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Status">
            <select disabled={!canEdit} value={status} onChange={(e) => setStatus(e.target.value as AdminEnquiryRow["status"])} className={adminSelectClass}>
              <option value="new">New</option>
              <option value="contacted">Contacted (manual)</option>
              <option value="resolved">Resolved</option>
              <option value="archived">Archived</option>
            </select>
          </FormField>
        </div>
        <FormField label="Internal Staff Notes">
          <textarea disabled={!canEdit} rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={adminTextareaClass} />
        </FormField>
        {canEdit && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const r = await updateEnquiryAction(enquiry.id, { status, internalNotes: notes });
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                else {
                  pushToast({ tone: "success", title: "Enquiry updated" });
                  router.refresh();
                }
              }}
              className={adminPrimaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Update</span>
            </button>
          </div>
        )}
      </FormSection>
    </div>
  );
}

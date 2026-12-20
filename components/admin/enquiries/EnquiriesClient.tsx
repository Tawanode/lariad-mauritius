"use client";

import Link from "next/link";
import { MessageSquare } from "lucide-react";
import type { AdminEnquiryRow } from "@/lib/admin/phase3b-types";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { EmptyState } from "@/components/admin/ui/EmptyState";

const BADGE_STYLE: Record<AdminEnquiryRow["status"], string> = {
  new: "bg-[#263E32]/12 text-[#263E32] border-[#263E32]/25",
  contacted: "bg-[#E6D4B7]/50 text-[#5A4728] border-[#C9B18A]",
  resolved: "bg-[#F8F5EE] text-[#4B5048] border-[#E6D4B7]",
  archived: "bg-[#62685F]/12 text-[#4B5048] border-[#62685F]/25",
};

export function EnquiriesClient({
  enquiries,
}: {
  enquiries: AdminEnquiryRow[];
}) {
  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Enquiries" }]}
        title="Guest Enquiries"
        subtitle="Only enquiries persisted server-side appear here. Opening WhatsApp on the public website does not guarantee message delivery."
      />

      <div className="rounded-[6px] border border-[#B87D3B]/35 bg-[#B87D3B]/[0.07] px-4 py-3 text-xs text-[#6B4214] leading-[1.55]">
        <strong>Privacy &amp; Persistence Notice:</strong> The public Contact form currently launches a direct WhatsApp conversation without storing personal guest data in the database. Server-side enquiry storage remains inactive until privacy approval and rate-limiting policy are finalized.
      </div>

      {enquiries.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No persisted enquiries yet"
          description="Guest messages initiated via WhatsApp stay directly in WhatsApp. Any enquiries explicitly saved through a future approved backend workflow will appear here."
        />
      ) : (
        <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
                <th className="px-4 py-3">Guest</th>
                <th className="px-4 py-3">Property / Room</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F5EE]">
              {enquiries.map((e) => (
                <tr key={e.id} className="hover:bg-[#F8F5EE]/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#232923]">{e.fullName}</p>
                    <p className="text-[#62685F]">{e.email || e.phone || "—"}</p>
                  </td>
                  <td className="px-4 py-3 text-[#62685F]">
                    {e.propertyName || "General"}
                    {e.roomCategoryName ? ` · ${e.roomCategoryName}` : ""}
                  </td>
                  <td className="px-4 py-3 text-[#62685F]">
                    {e.checkIn && e.checkOut ? `${e.checkIn} → ${e.checkOut}` : "Flexible"}
                  </td>
                  <td className="px-4 py-3 text-[#62685F]">{e.channel}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold capitalize ${BADGE_STYLE[e.status]}`}>
                      {e.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/enquiries/${e.id}`} className="font-semibold text-[#263E32] hover:underline">
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

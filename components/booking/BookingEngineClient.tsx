"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck, ExternalLink, MessageCircle } from "lucide-react";

interface BookingEngineClientProps {
  propertyName: string;
  propertySlug: string;
  roomName: string | null;
  roomSlug: string | null;
  bookingMode: "enquiry_only" | "smoobu_link" | "smoobu_embed";
  hostedBookingUrl: string | null;
  embedUrl: string | null;
  phone: string | null;
  whatsAppUrl: string | null;
}

export function BookingEngineClient({
  propertyName,
  propertySlug,
  roomName,
  roomSlug,
  bookingMode,
  hostedBookingUrl,
  embedUrl,
  phone,
  whatsAppUrl,
}: BookingEngineClientProps) {
  const [iframeFailed, setIframeFailed] = useState(false);

  const enquiryParams = new URLSearchParams();
  enquiryParams.set("property", propertySlug);
  if (roomSlug) enquiryParams.set("room", roomSlug);
  const enquiryHref = `/contact?${enquiryParams.toString()}#enquiry-form`;

  if (bookingMode === "smoobu_embed" && embedUrl && !iframeFailed) {
    return (
      <div className="space-y-4">
        <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white">
          <iframe
            src={embedUrl}
            title={`Booking engine for ${roomName ? `${roomName} at ` : ""}${propertyName}`}
            className="w-full min-h-[680px] border-0"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() => setIframeFailed(true)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-button text-[#62685F]">
          <span>Secure booking powered directly by Smoobu.</span>
          <div className="flex flex-wrap items-center gap-4">
            {hostedBookingUrl ? (
              <a
                href={hostedBookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline"
              >
                Open hosted booking page
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
            <Link href={enquiryHref} className="hover:text-[#263E32] underline">
              Send an enquiry instead
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (bookingMode === "smoobu_link" && hostedBookingUrl) {
    return (
      <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 sm:p-10 text-center space-y-5 max-w-2xl mx-auto">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#263E32]/10 text-[#263E32]">
          <CalendarCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-[30px] sm:text-[36px] text-[#232923] font-normal">
            Continue to Official Booking
          </h2>
          <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
            Real-time availability and reservation confirmation for{" "}
            <strong className="font-medium text-[#232923]">
              {roomName ? `${roomName} at ` : ""}
              {propertyName}
            </strong>{" "}
            are handled securely on our official Smoobu booking page.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <a
            href={hostedBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-7 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors"
          >
            <span>Check Availability &amp; Book</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <Link
            href={enquiryHref}
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/40 hover:border-[#263E32] px-7 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors"
          >
            Send Enquiry
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-6 sm:p-10 text-center space-y-5 max-w-2xl mx-auto">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E6D4B7]/45 text-[#263E32]">
        <MessageCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <h2 className="font-display text-[30px] sm:text-[36px] text-[#232923] font-normal">
          Direct Reservation Enquiries
        </h2>
        <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
          Online instant booking for{" "}
          <strong className="font-medium text-[#232923]">
            {roomName ? `${roomName} at ` : ""}
            {propertyName}
          </strong>{" "}
          is not yet enabled. Please send us your preferred dates directly and our team will confirm availability promptly in English or French.
        </p>
      </div>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link
          href={enquiryHref}
          className="w-full sm:w-auto inline-flex items-center justify-center rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-7 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors"
        >
          Enquire About Your Stay
        </Link>
        {whatsAppUrl ? (
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#263E32]/40 hover:border-[#263E32] px-7 py-3.5 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>WhatsApp {phone ?? ""}</span>
          </a>
        ) : null}
      </div>
      <p className="text-xs font-button text-[#62685F]">
        No payment details are collected on this website.
      </p>
    </div>
  );
}

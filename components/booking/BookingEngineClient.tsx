"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bath,
  BedDouble,
  CalendarCheck,
  ExternalLink,
  MessageCircle,
  Phone,
  ShieldCheck,
  Users,
} from "lucide-react";

export interface BookingRoomCardData {
  id: string;
  slug: string;
  name: string;
  categoryLabel: string | null;
  maxGuests: number;
  bedroomCount: number | null;
  bathroomCount: number | null;
  bedConfiguration: string | null;
  shortDescription: string | null;
  detailHref: string;
  verifiedBookingUrl: string | null;
  isHighlighted: boolean;
}

interface BookingEngineClientProps {
  propertyName: string;
  propertySlug: string;
  currency: string;
  selectedRoomSlug: string | null;
  rooms: BookingRoomCardData[];
  bookingMode: "enquiry_only" | "smoobu_link" | "smoobu_embed";
  hostedBookingUrl: string | null;
  embedUrl: string | null;
  enquiryFallbackEnabled: boolean;
  phone: string | null;
  whatsAppUrl: string | null;
  properties: Array<{ slug: string; name: string; isActive: boolean }>;
}

function buildEnquiryHref(propertySlug: string, roomSlug?: string | null): string {
  const params = new URLSearchParams();
  params.set("property", propertySlug);
  if (roomSlug) params.set("room", roomSlug);
  return `/contact?${params.toString()}#enquiry-form`;
}

function formatCount(value: number | null, singular: string, plural: string): string | null {
  if (value === null || !Number.isFinite(value) || value <= 0) return null;
  return `${value} ${value === 1 ? singular : plural}`;
}

export function BookingEngineClient({
  propertyName,
  propertySlug,
  currency,
  selectedRoomSlug,
  rooms,
  bookingMode,
  hostedBookingUrl,
  embedUrl,
  enquiryFallbackEnabled,
  phone,
  whatsAppUrl,
  properties,
}: BookingEngineClientProps) {
  const [iframeFailed, setIframeFailed] = useState(false);

  const generalEnquiryHref = buildEnquiryHref(propertySlug, selectedRoomSlug);
  const showHostedGeneral = bookingMode === "smoobu_link" && Boolean(hostedBookingUrl);
  const showFallbackPanel =
    enquiryFallbackEnabled || (!showHostedGeneral && bookingMode !== "smoobu_embed");

  if (bookingMode === "smoobu_embed" && embedUrl && !iframeFailed) {
    return (
      <div className="space-y-6">
        <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white">
          <iframe
            src={embedUrl}
            title={`Booking engine for ${propertyName}`}
            className="w-full min-h-[680px] border-0"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            referrerPolicy="strict-origin-when-cross-origin"
            onError={() => setIframeFailed(true)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-button text-[#62685F]">
          <span>
            Live availability, {currency} pricing, and checkout are handled securely by Smoobu.
          </span>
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
            {enquiryFallbackEnabled ? (
              <Link href={generalEnquiryHref} className="hover:text-[#263E32] underline">
                Send an enquiry instead
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 md:space-y-12">
      {/* Multi-property selector (only shown when > 1 published property exists) */}
      {properties.length > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {properties.map((prop) => (
            <Link
              key={prop.slug}
              href={`/booking?property=${encodeURIComponent(prop.slug)}`}
              className={`rounded-[4px] border px-4 py-2 font-button text-xs font-medium uppercase tracking-[0.12em] transition-colors ${
                prop.isActive
                  ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                  : "border-[#E6D4B7] bg-white text-[#263E32] hover:border-[#263E32]"
              }`}
            >
              {prop.name}
            </Link>
          ))}
        </div>
      ) : null}

      {/* Dynamic Accommodation Selection Cards */}
      {rooms.length > 0 ? (
        <div
          className={`grid grid-cols-1 gap-6 ${
            rooms.length === 1
              ? "max-w-xl mx-auto"
              : rooms.length === 2
                ? "md:grid-cols-2 max-w-[1040px] mx-auto"
                : "md:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {rooms.map((room) => {
            const roomEnquiryHref = buildEnquiryHref(propertySlug, room.slug);
            const bedroomLabel = formatCount(room.bedroomCount, "Bedroom", "Bedrooms");
            const bathroomLabel = formatCount(room.bathroomCount, "Bathroom", "Bathrooms");
            const isInstantBookable = Boolean(room.verifiedBookingUrl);

            return (
              <article
                key={room.id}
                className={`flex flex-col justify-between rounded-[6px] border bg-white p-6 sm:p-8 transition-colors ${
                  room.isHighlighted
                    ? "border-[#263E32] ring-1 ring-[#263E32]/20"
                    : "border-[#E6D4B7]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="font-button text-[11px] font-semibold uppercase tracking-[0.2em] text-[#263E32]">
                        {room.categoryLabel || "Self-Catering Apartment"}
                      </p>
                      <h2 className="font-display text-[32px] sm:text-[36px] text-[#232923] font-normal leading-[1.12]">
                        {room.name}
                      </h2>
                    </div>
                    {room.isHighlighted ? (
                      <span className="rounded-[4px] bg-[#E6D4B7]/55 px-2.5 py-1 font-button text-[10px] font-semibold uppercase tracking-[0.14em] text-[#263E32]">
                        Selected
                      </span>
                    ) : null}
                  </div>

                  {/* Verified Capacity & Layout Metadata */}
                  <dl className="flex flex-wrap gap-x-5 gap-y-2.5 border-y border-[#E6D4B7]/65 py-4 font-button text-[13px] text-[#232923]">
                    <div className="inline-flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-[#263E32] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                      <dt className="sr-only">Maximum capacity</dt>
                      <dd>Up to {room.maxGuests} {room.maxGuests === 1 ? "guest" : "guests"}</dd>
                    </div>
                    {bedroomLabel ? (
                      <div className="inline-flex items-center gap-1.5">
                        <BedDouble className="h-4 w-4 text-[#263E32] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <dt className="sr-only">Bedrooms</dt>
                        <dd>{bedroomLabel}</dd>
                      </div>
                    ) : null}
                    {bathroomLabel ? (
                      <div className="inline-flex items-center gap-1.5">
                        <Bath className="h-4 w-4 text-[#263E32] shrink-0" strokeWidth={1.6} aria-hidden="true" />
                        <dt className="sr-only">Bathrooms</dt>
                        <dd>{bathroomLabel}</dd>
                      </div>
                    ) : null}
                    {room.bedConfiguration ? (
                      <div className="w-full text-[#62685F]">
                        <dt className="sr-only">Bed configuration</dt>
                        <dd>Bedding: {room.bedConfiguration}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {room.shortDescription ? (
                    <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                      {room.shortDescription}
                    </p>
                  ) : null}
                </div>

                {/* Card Actions */}
                <div className="mt-7 space-y-3">
                  {isInstantBookable && room.verifiedBookingUrl ? (
                    <a
                      href={room.verifiedBookingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
                    >
                      <span>Check Availability</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <>
                      <Link
                        href={roomEnquiryHref}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
                      >
                        <span>Send Enquiry</span>
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </Link>
                      <p className="text-center font-button text-xs text-[#62685F]">
                        Direct enquiry only — online booking is not yet enabled for this apartment.
                      </p>
                    </>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1 font-button text-xs">
                    <Link
                      href={room.detailHref}
                      className="inline-flex items-center gap-1 font-medium text-[#263E32] hover:underline"
                    >
                      <span>Apartment Details</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    {isInstantBookable && enquiryFallbackEnabled ? (
                      <Link
                        href={roomEnquiryHref}
                        className="text-[#62685F] hover:text-[#263E32] underline underline-offset-2"
                      >
                        Ask a question
                      </Link>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}

      {/* General View All Availability Panel (Smoobu hosted engine) */}
      {showHostedGeneral && hostedBookingUrl ? (
        <div className="max-w-[1040px] mx-auto rounded-[6px] border border-[#E6D4B7] bg-[#263E32] p-6 sm:p-8 text-[#F8F5EE] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 font-button text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E6D4B7]">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
              <span>Official Smoobu Booking Engine</span>
            </div>
            <h2 className="font-display text-[28px] sm:text-[32px] font-normal leading-[1.15]">
              Compare Dates Across All Apartments
            </h2>
            <p className="font-button text-[14px] sm:text-[15px] text-[#F8F5EE]/85 leading-[1.65]">
              Search all available apartments together with live availability, genuine {currency} pricing, and secure checkout handled directly by Smoobu.
            </p>
          </div>
          <a
            href={hostedBookingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full md:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#E6D4B7] hover:bg-[#F8F5EE] px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
          >
            <span>View All Availability</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      ) : null}

      {/* Direct Enquiry & WhatsApp Fallback */}
      {showFallbackPanel ? (
        <div className="max-w-[1040px] mx-auto rounded-[6px] border border-[#E6D4B7] bg-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="font-display text-[26px] sm:text-[30px] text-[#232923] font-normal leading-[1.18]">
              {showHostedGeneral
                ? "Prefer to Contact Us Directly?"
                : "Direct Reservation Enquiries"}
            </h2>
            <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
              {showHostedGeneral
                ? `Have a question about arrival times, airport transfers, or stays at ${propertyName}? Reach us directly in English or French.`
                : `Online instant booking for ${propertyName} is currently unavailable. Send us your preferred dates and our team will reply promptly in English or French.`}
            </p>
            <p className="inline-flex items-center gap-1.5 font-button text-xs text-[#62685F] pt-0.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#263E32]" aria-hidden="true" />
              <span>No payment details are collected on this website.</span>
            </p>
          </div>
          <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <Link
              href={generalEnquiryHref}
              className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/45 hover:border-[#263E32] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
            >
              Contact &amp; Enquiry
            </Link>
            {whatsAppUrl ? (
              <a
                href={whatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            ) : null}
            {phone ? (
              <a
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center justify-center gap-1.5 px-2 py-2 font-button text-xs font-medium text-[#263E32] hover:underline"
              >
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{phone}</span>
              </a>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

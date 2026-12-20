import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getPublishedProperties } from "@/lib/repositories";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  sanitizeSmoobuBookingUrl,
  sanitizeSmoobuEmbedUrl,
} from "@/lib/integrations/smoobu/config";
import { BookingEngineClient } from "@/components/booking/BookingEngineClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Book Your Stay | L'Escale Vanille, Tahiti",
  description:
    "Check availability via our official booking partner or send a direct reservation enquiry for L'Escale Vanille in Fa'a'ā, Tahiti.",
  canonicalPath: "/booking",
});

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ property?: string; room?: string }>;
}) {
  const { property: propertySlugParam, room: roomSlugParam } = await searchParams;
  const { properties } = await getPublishedProperties();

  const selectedProperty =
    (propertySlugParam &&
      properties.find((p) => p.slug === propertySlugParam)) ||
    properties.find((p) => p.isPrimary) ||
    properties[0] ||
    null;

  const selectedRoom =
    selectedProperty && roomSlugParam
      ? selectedProperty.rooms.find((r) => r.slug === roomSlugParam) ?? null
      : null;

  const hostedBookingUrl = sanitizeSmoobuBookingUrl(
    selectedRoom?.bookingUrlOverride ?? selectedProperty?.smoobuBookingUrl
  );
  const embedUrl = sanitizeSmoobuEmbedUrl(selectedProperty?.smoobuEmbedUrl);
  const effectiveMode = selectedProperty?.bookingMode ?? "enquiry_only";

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      <section className="pt-24 sm:pt-28 pb-10 md:pb-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
            <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
              <li>
                <Link href="/" className="hover:text-[#263E32] transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  Reservations
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-[780px] mx-auto text-center">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              {selectedProperty?.city
                ? `${selectedProperty.city.toUpperCase()} · FRENCH POLYNESIA`
                : "DIRECT RESERVATIONS"}
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              {selectedRoom ? `Book ${selectedRoom.name}` : "Book Your Stay"}
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl mx-auto">
              {selectedProperty
                ? `Plan your independent stay at ${selectedProperty.name} with verified availability or a direct enquiry.`
                : "Send a direct reservation enquiry to confirm availability and arrival arrangements."}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 pb-16 md:pb-24">
        <BookingEngineClient
          propertyName={selectedProperty?.name ?? "L'Escale Vanille"}
          propertySlug={selectedProperty?.slug ?? "lescale-vanille"}
          roomName={selectedRoom?.name ?? null}
          roomSlug={selectedRoom?.slug ?? null}
          bookingMode={effectiveMode}
          hostedBookingUrl={hostedBookingUrl}
          embedUrl={embedUrl}
          phone={selectedProperty?.phone ?? "+689 89 73 55 76"}
          whatsAppUrl={
            selectedProperty?.whatsAppUrl ??
            "https://wa.me/68989735576?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20a%20stay%20at%20L'Escale%20Vanille."
          }
        />
      </section>
    </div>
  );
}

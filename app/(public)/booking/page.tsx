import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getPublishedProperties } from "@/lib/repositories";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildSmoobuApartmentBookingUrl,
  sanitizeExternalBookingUrl,
} from "@/lib/media/resolve";
import { sanitizeSmoobuEmbedUrl } from "@/lib/integrations/smoobu/config";
import {
  BookingEngineClient,
  type BookingRoomCardData,
} from "@/components/booking/BookingEngineClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Book Your Stay | L'Escale Vanille, Tahiti",
  description:
    "Check live availability and XPF pricing for Vanira Iti and Vanira Nui through our official Smoobu booking engine, or contact L'Escale Vanille directly.",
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

  const effectiveMode = selectedProperty?.bookingMode ?? "enquiry_only";
  const hostedBookingUrl = sanitizeExternalBookingUrl(
    selectedProperty?.smoobuBookingUrl
  );
  const embedUrl = sanitizeSmoobuEmbedUrl(selectedProperty?.smoobuEmbedUrl);
  const enquiryFallbackEnabled = selectedProperty?.enquiryFallbackEnabled ?? true;

  const roomCards: BookingRoomCardData[] = (selectedProperty?.rooms ?? []).map(
    (room) => {
      const verifiedUrl =
        effectiveMode === "smoobu_link"
          ? sanitizeExternalBookingUrl(room.bookingUrlOverride) ??
            buildSmoobuApartmentBookingUrl(
              hostedBookingUrl,
              room.verifiedSmoobuApartmentId
            )
          : null;

      return {
        id: room.id,
        slug: room.slug,
        name: room.name,
        categoryLabel: room.categoryLabel,
        maxGuests: room.maxGuests,
        bedroomCount: room.bedroomCount,
        bathroomCount: room.bathroomCount,
        bedConfiguration: room.bedConfiguration,
        shortDescription: room.shortDescription,
        detailHref: `/properties/${selectedProperty?.slug ?? "lescale-vanille"}/rooms/${room.slug}`,
        verifiedBookingUrl: verifiedUrl,
        isHighlighted: selectedRoom?.slug === room.slug,
      };
    }
  );

  const locationEyebrow = selectedProperty?.city
    ? `${selectedProperty.city.toUpperCase()} · FRENCH POLYNESIA`
    : "DIRECT RESERVATIONS";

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
              {locationEyebrow}
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              Book Your Stay
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl mx-auto">
              {selectedProperty && effectiveMode !== "enquiry_only" && hostedBookingUrl
                ? `Choose your apartment at ${selectedProperty.name} to check live availability and verified ${selectedProperty.currency} rates on our official Smoobu booking page.`
                : selectedProperty
                  ? `Select an apartment at ${selectedProperty.name} to enquire directly with our team about dates and availability.`
                  : "Send a direct reservation enquiry to confirm availability and arrival arrangements."}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 pb-16 md:pb-24">
        <BookingEngineClient
          propertyName={selectedProperty?.name ?? "L'Escale Vanille"}
          propertySlug={selectedProperty?.slug ?? "lescale-vanille"}
          currency={selectedProperty?.currency ?? "XPF"}
          selectedRoomSlug={selectedRoom?.slug ?? null}
          rooms={roomCards}
          bookingMode={effectiveMode}
          hostedBookingUrl={hostedBookingUrl}
          embedUrl={embedUrl}
          enquiryFallbackEnabled={enquiryFallbackEnabled}
          phone={selectedProperty?.phone ?? "+689 89 73 55 76"}
          whatsAppUrl={
            selectedProperty?.whatsAppUrl ??
            "https://wa.me/68989735576?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20a%20stay%20at%20L'Escale%20Vanille."
          }
          properties={properties.map((p) => ({
            slug: p.slug,
            name: p.name,
            isActive: p.slug === selectedProperty?.slug,
          }))}
        />
      </section>
    </div>
  );
}

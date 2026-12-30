import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getPublishedProperties } from "@/lib/repositories";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildSmoobuEmbedEndpointUrl,
  sanitizeSmoobuEmbedUrl,
} from "@/lib/integrations/smoobu/config";
import {
  BookingEngineClient,
  type BookingRoomCardData,
} from "@/components/booking/BookingEngineClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = buildPageMetadata({
  title: "Book Your Stay | L'Escale Vanille, Tahiti",
  description:
    "Check live availability, real-time XPF rates, and reserve Vanira Iti or Vanira Nui directly on L'Escale Vanille through our official embedded Smoobu booking engine.",
  canonicalPath: "/booking",
  noindex: true,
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

  // Validate room strictly against published apartments for the selected property
  const normalizedRoomParam = roomSlugParam?.trim().toLowerCase() ?? "";
  const selectedRoom =
    selectedProperty && normalizedRoomParam
      ? selectedProperty.rooms.find(
          (r) =>
            r.slug.toLowerCase() === normalizedRoomParam &&
            Boolean(r.verifiedSmoobuApartmentId)
        ) ??
        selectedProperty.rooms.find(
          (r) => r.slug.toLowerCase() === normalizedRoomParam
        ) ??
        null
      : null;

  const baseEmbedUrl =
    sanitizeSmoobuEmbedUrl(selectedProperty?.smoobuEmbedUrl) ??
    sanitizeSmoobuEmbedUrl(selectedProperty?.smoobuBookingUrl);

  const effectiveMode = selectedProperty?.bookingMode ?? "enquiry_only";
  const hasEmbeddedEngine =
    effectiveMode !== "enquiry_only" && Boolean(baseEmbedUrl);

  const enquiryFallbackEnabled =
    selectedProperty?.enquiryFallbackEnabled ?? true;

  const roomCards: BookingRoomCardData[] = (selectedProperty?.rooms ?? []).map(
    (room) => {
      const verifiedAptId = room.verifiedSmoobuApartmentId ?? null;
      const roomEmbedUrl =
        hasEmbeddedEngine && verifiedAptId
          ? buildSmoobuEmbedEndpointUrl(baseEmbedUrl, verifiedAptId)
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
        heroImageUrl: room.heroImage?.url ?? null,
        heroImageAlt: room.heroImage?.alt ?? room.name,
        detailHref: `/properties/${selectedProperty?.slug ?? "lescale-vanille"}/rooms/${room.slug}`,
        verifiedSmoobuApartmentId: verifiedAptId,
        embedEndpointUrl: roomEmbedUrl,
        isSelected: selectedRoom?.slug === room.slug,
      };
    }
  );

  // Only pass an apartment-specific embed URL if the room is validated AND mapped
  const activeEmbedUrl =
    hasEmbeddedEngine && selectedRoom?.verifiedSmoobuApartmentId
      ? buildSmoobuEmbedEndpointUrl(
          baseEmbedUrl,
          selectedRoom.verifiedSmoobuApartmentId
        )
      : hasEmbeddedEngine
        ? baseEmbedUrl
        : null;

  const isPrimaryProperty = selectedProperty?.isPrimary ?? true;

  const locationEyebrow = selectedProperty?.city
    ? `${selectedProperty.city.toUpperCase()} · FRENCH POLYNESIA`
    : "DIRECT RESERVATIONS";

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      <section className="pt-24 sm:pt-28 pb-8 md:pb-10">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-5 md:mb-7">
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
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[58px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              {selectedRoom && selectedRoom.verifiedSmoobuApartmentId
                ? `Reserve ${selectedRoom.name}`
                : "Book Your Stay"}
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.68] max-w-2xl mx-auto">
              {hasEmbeddedEngine && selectedProperty
                ? `Check live availability, real-time ${selectedProperty.currency} pricing, and complete your reservation securely right here at ${selectedProperty.name}.`
                : selectedProperty
                  ? `Select an apartment at ${selectedProperty.name} to enquire directly with our team about dates and availability.`
                  : "Send a direct reservation enquiry to confirm availability and arrival arrangements."}
            </p>
          </div>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8 pb-16 md:pb-24">
        <BookingEngineClient
          propertyName={selectedProperty?.name ?? "L'Escale Vanille"}
          propertySlug={selectedProperty?.slug ?? "lescale-vanille"}
          isPrimaryProperty={isPrimaryProperty}
          currency={selectedProperty?.currency ?? "XPF"}
          selectedRoomSlug={selectedRoom?.slug ?? null}
          rooms={roomCards}
          hasEmbeddedEngine={hasEmbeddedEngine}
          activeEmbedUrl={activeEmbedUrl}
          enquiryFallbackEnabled={enquiryFallbackEnabled}
          phone={selectedProperty?.phone ?? "+689 89 73 55 76"}
          whatsAppUrl={
            selectedProperty?.whatsAppUrl ??
            "https://wa.me/68989735576?text=Hello%2C%20I%20would%20like%20to%20enquire%20about%20a%20stay%20at%20L'Escale%20Vanille."
          }
          addressText={
            selectedProperty
              ? [
                  selectedProperty.addressLine,
                  [selectedProperty.postalCode, selectedProperty.city]
                    .filter(Boolean)
                    .join(" "),
                  selectedProperty.region,
                ]
                  .filter(Boolean)
                  .join(", ")
              : "2 Aroa Aline, 98702 Fa'a'ā, Tahiti, French Polynesia"
          }
          googleMapsUrl={
            selectedProperty?.googleMapsUrl ??
            "https://www.google.com/maps/dir/?api=1&destination=2+Aroa+Aline,+98702+Faaa,+Tahiti,+French+Polynesia"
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

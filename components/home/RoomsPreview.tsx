import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Users,
  BedDouble,
  Bath,
  UtensilsCrossed,
  Wind,
  Wifi,
} from "lucide-react";
import { rooms as defaultRooms } from "@/data/content";
import type { PublicRoomSummary } from "@/types/domain";

const ROOM_ALT_TEXT: Record<string, string> = {
  "studio-apartment":
    "Bright Self-Catering Studio Apartment with double bed, air conditioning, and garden outlook at L'Escale Vanille in Fa'a'ā, Tahiti",
  "one-bedroom-apartment":
    "Spacious One-Bedroom Holiday Apartment with double bed and sofa beds at L'Escale Vanille near Tahiti-Faa'a Airport",
};

interface RoomsPreviewProps {
  rooms?: PublicRoomSummary[];
  propertySlug?: string;
}

export default function RoomsPreview({
  rooms: dbRooms,
  propertySlug = "lescale-vanille",
}: RoomsPreviewProps = {}) {
  const displayRooms =
    dbRooms && dbRooms.length > 0
      ? dbRooms.map((r) => ({
          id: r.slug,
          name: r.name,
          description: r.shortDescription ?? "",
          capacity: `Sleeps up to ${r.maxGuests} ${r.maxGuests === 1 ? "Guest" : "Guests"}`,
          bedConfig: r.bedConfiguration ?? "Double Bed",
          image: r.heroImage?.url ?? "/images/lescale-vanille-studio-bedroom.webp",
          alt: r.heroImage?.alt || ROOM_ALT_TEXT[r.slug] || `${r.name} at L'Escale Vanille in Fa'a'ā, Tahiti`,
        }))
      : defaultRooms.map((r) => ({
          id: r.id,
          name: r.name,
          description: r.description,
          capacity: r.capacity,
          bedConfig: r.bedConfig,
          image: r.image,
          alt: ROOM_ALT_TEXT[r.id] || `${r.name} at L'Escale Vanille in Fa'a'ā, Tahiti`,
        }));

  return (
    <section
      aria-labelledby="rooms-heading"
      className="bg-white py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 md:mb-16 gap-5">
          <div className="max-w-2xl">
            <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              ACCOMMODATION
            </p>
            <h2
              id="rooms-heading"
              className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Self-Catering Apartments in Fa&apos;a&apos;ā, Tahiti
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Choose between our bright studio apartment for solo travellers and couples, or our spacious one-bedroom layout designed for families and small groups.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0 self-start md:self-auto">
            <Link
              href="/properties"
              className="font-button text-sm font-medium text-[#62685F] hover:text-[#263E32] border-b border-transparent hover:border-[#263E32]/40 pb-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
            >
              Our Properties
            </Link>
            <Link
              href="/rooms"
              className="group font-button text-sm font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-1 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
            >
              View All Accommodation
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        <div className="space-y-14 lg:space-y-20">
          {displayRooms.map((room, index) => {
            const isEven = index % 2 === 0;
            const altText = room.alt;
            const roomHref = `/properties/${propertySlug}/rooms/${room.id}`;

            return (
              <article
                key={room.id}
                className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-14 items-center"
              >
                {/* Image: always first on mobile, alternating on desktop */}
                <div
                  className={`lg:col-span-7 ${
                    isEven ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <Link
                    href={roomHref}
                    className="relative block w-full aspect-[4/3] rounded-[6px] overflow-hidden group bg-[#F8F5EE]"
                  >
                    <Image
                      src={room.image}
                      alt={altText}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </Link>
                </div>

                {/* Content */}
                <div
                  className={`lg:col-span-5 flex flex-col gap-5 ${
                    isEven ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <h3 className="font-display text-[28px] sm:text-[34px] text-[#232923] font-normal leading-[1.18]">
                    <Link
                      href={roomHref}
                      className="hover:text-[#263E32] transition-colors"
                    >
                      {room.name}
                    </Link>
                  </h3>

                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
                    {room.description}.
                  </p>

                  <ul
                    aria-label={`${room.name} features`}
                    className="grid grid-cols-2 gap-x-4 gap-y-2.5 py-4 border-y border-[#E6D4B7]/60 text-[13px] sm:text-sm font-button text-[#232923]"
                  >
                    <li className="flex items-center gap-2">
                      <Users
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>{room.capacity}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <BedDouble
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>{room.bedConfig}</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Bath
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>Private bathroom</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <UtensilsCrossed
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>Self-catering kitchenette</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Wind
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>Air conditioning</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Wifi
                        className="w-4 h-4 text-[#263E32] shrink-0"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span>Free Wi-Fi</span>
                    </li>
                  </ul>

                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <Link
                      href={`/contact?room=${room.id}#enquiry-form`}
                      className="inline-flex items-center justify-center bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] rounded-[4px] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
                    >
                      Enquire Now
                    </Link>
                    <Link
                      href={`/rooms#${room.id}`}
                      className="font-button text-xs sm:text-[13px] font-medium uppercase tracking-[0.12em] text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                    >
                      Explore Apartment
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

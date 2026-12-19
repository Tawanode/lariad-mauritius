import Link from "next/link";
import Image from "next/image";
import {
  ChevronRight,
  Plane,
  Trees,
  UtensilsCrossed,
  Wifi,
  Wind,
  Bath,
  Car,
  Sparkles,
  ShieldCheck,
  MapPin,
  Phone,
  MessageCircle,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { propertyDetails, rooms } from "@/data/content";
import RoomBookingButton from "@/components/rooms/RoomBookingButton";
import AboutLocationMap from "@/components/about/AboutLocationMap";

const highlights = [
  {
    icon: Plane,
    title: "Convenient Location",
    description:
      "Located 500 metres (about a 7-minute walk) from Tahiti-Faa'a International Airport, with straightforward road access to Papeete's waterfront, markets, shops, and coastal routes around Tahiti.",
  },
  {
    icon: Trees,
    title: "Peaceful Surroundings",
    description:
      "Set along a calm residential street in Fa'a'ā with a tropical garden, shaded outdoor seating, and covered walkways where guests can unwind between journeys.",
  },
  {
    icon: UtensilsCrossed,
    title: "Independent Stays",
    description:
      "Self-catering holiday apartments equipped with private kitchenettes, private bathrooms, air conditioning, and free Wi-Fi so guests can settle in comfortably on their own schedule.",
  },
];

const verifiedFacilities = [
  {
    icon: Wind,
    label: "Air-conditioned apartments",
    scope: "Private",
  },
  {
    icon: UtensilsCrossed,
    label: "Private self-catering kitchenette",
    scope: "Private",
  },
  {
    icon: Bath,
    label: "Private en-suite bathroom & toiletries",
    scope: "Private",
  },
  {
    icon: Wifi,
    label: "Free high-speed Wi-Fi",
    scope: "Property-wide",
  },
  {
    icon: Trees,
    label: "Tropical garden & outdoor seating",
    scope: "Shared grounds",
  },
  {
    icon: Car,
    label: "Free private on-site & bicycle parking",
    scope: "On-site",
  },
  {
    icon: Sparkles,
    label: "Weekly housekeeping & fresh linens",
    scope: "Included service",
  },
  {
    icon: ShieldCheck,
    label: "Secure key access & exterior CCTV",
    scope: "Safety & access",
  },
];

const galleryPreview = [
  {
    src: "/images/lescale-vanille-terrace-walkway.webp",
    alt: "Private outdoor balcony and tropical seating area at L'Escale Vanille in Fa'a'ā, Tahiti",
  },
  {
    src: "/images/lescale-vanille-kitchenette.webp",
    alt: "Self-catering apartment kitchenette and dining space at L'Escale Vanille, Tahiti",
  },
  {
    src: "/images/lescale-vanille-private-bathroom.webp",
    alt: "Clean private en-suite bathroom with shower and fresh towels at L'Escale Vanille",
  },
];

const apartmentSummary = rooms
  .map((room) => `${room.name} (${room.capacity.toLowerCase()})`)
  .join(" & ");

export default function AboutContent() {
  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      {/* 1. Compact Breadcrumb & Minimal Text-Only Intro */}
      <section className="bg-[#F8F5EE] pt-24 sm:pt-28 pb-10 md:pb-14">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-8 md:mb-10">
            <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  About
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-[880px] mx-auto text-center">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3 sm:mb-4">
              OUR LITTLE CORNER OF TAHITI
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[62px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4 sm:mb-5">
              A Warm Welcome to L&apos;Escale Vanille
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl mx-auto">
              Discover a peaceful place to rest, recharge and experience Tahiti at
              your own pace.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Property Introduction */}
      <section
        aria-labelledby="our-property-heading"
        className="bg-[#F8F5EE] pb-14 md:pb-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            {/* Editorial Copy (first on mobile, right on desktop) */}
            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium">
                OUR PROPERTY
              </p>
              <h2
                id="our-property-heading"
                className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
              >
                A Little Piece of Home in Tahiti
              </h2>
              <div className="space-y-4 font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.75]">
                <p>
                  L&apos;Escale Vanille offers licensed self-catering holiday
                  apartments tucked along a quiet residential street in Fa&apos;a&apos;ā,
                  Tahiti. Just 500 metres from Tahiti-Faa&apos;a International
                  Airport, our setting pairs calm tropical surroundings with
                  effortless arrivals and departures.
                </p>
                <p>
                  Designed for independent travellers, each air-conditioned
                  apartment includes a private bathroom and kitchenette—ideal for
                  overnight transits, short island breaks, or extended stays in
                  French Polynesia. From here, Papeete&apos;s waterfront, markets,
                  and the rest of Tahiti are easily within reach.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/rooms"
                  className="inline-flex items-center gap-2 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span>Explore Our Apartments</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Authentic Property Photo (second on mobile, left on desktop) */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-[#EFE8DB]">
                <Image
                  src="/images/lescale-vanille-tropical-garden.webp"
                  alt="Tropical garden walkway and lush greenery surrounding the apartments at L'Escale Vanille in Fa'a'ā, Tahiti"
                  fill
                  loading="eager"
                  fetchPriority="high"
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Three-Column Property Highlights */}
      <section
        aria-labelledby="highlights-heading"
        className="bg-[#EFE8DB]/55 border-y border-[#E6D4B7]/65 py-14 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="max-w-[680px] mx-auto text-center mb-10 md:mb-14">
            <h2
              id="highlights-heading"
              className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
            >
              What Makes L&apos;Escale Vanille Special
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col items-start md:items-center md:text-center gap-3.5"
                >
                  <Icon
                    className="w-8 h-8 text-[#263E32]"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-[26px] lg:text-[28px] text-[#232923] font-normal leading-[1.2]">
                    {item.title}
                  </h3>
                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] max-w-sm">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Accommodation Comfort & Facilities */}
      <section
        aria-labelledby="facilities-heading"
        className="bg-white py-14 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                ACCOMMODATION &amp; FACILITIES
              </p>
              <h2
                id="facilities-heading"
                className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-4"
              >
                Thoughtfully Designed for Your Stay
              </h2>
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.75] max-w-xl">
                Every non-smoking apartment provides private comforts—including
                air conditioning, an en-suite bathroom, and a personal
                kitchenette—paired with practical shared grounds and on-site
                parking.
              </p>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 my-7">
                {verifiedFacilities.map((facility) => {
                  const Icon = facility.icon;
                  return (
                    <li
                      key={facility.label}
                      className="flex items-start gap-3 text-left"
                    >
                      <Icon
                        className="w-5 h-5 text-[#263E32] shrink-0 mt-0.5"
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block font-button text-sm sm:text-[15px] font-medium text-[#232923] leading-[1.4]">
                          {facility.label}
                        </span>
                        <span className="block font-button text-xs text-[#62685F] mt-0.5">
                          {facility.scope}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <Link
                href="/rooms"
                className="inline-flex items-center gap-2 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
              >
                <span>Explore Our Apartments</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] bg-[#F8F5EE]">
                <Image
                  src="/images/lescale-vanille-studio-bedroom.webp"
                  alt="Bright air-conditioned bedroom inside the self-catering apartment at L'Escale Vanille in Fa'a'ā, Tahiti"
                  fill
                  loading="lazy"
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Editorial Philosophy Band */}
      <section
        aria-labelledby="philosophy-heading"
        className="bg-[#E6D4B7] py-14 md:py-20 lg:py-24"
      >
        <div className="max-w-[860px] mx-auto px-5 sm:px-6 text-center">
          <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32]/85 font-medium mb-4">
            THE L&apos;ESCALE VANILLE EXPERIENCE
          </p>
          <h2
            id="philosophy-heading"
            className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#263E32] font-normal leading-[1.14] mb-5"
          >
            Comfort, Simplicity and a Sense of Belonging
          </h2>
          <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#263E32]/90 leading-[1.75]">
            Whether Tahiti is your final destination or a calm pause between
            island flights, we keep hospitality simple and dependable. A quiet
            neighbourhood street, spotless private spaces, thoughtful everyday
            essentials, and flexible arrivals allow you to step off the plane,
            breathe out, and feel comfortably at home from the very first night.
          </p>
        </div>
      </section>

      {/* 6. Location Section with Click-to-Load Map */}
      <section
        aria-labelledby="location-heading"
        className="bg-white py-14 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium">
                LOCATION
              </p>
              <h2
                id="location-heading"
                className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
              >
                Our Home in Fa&apos;a&apos;ā
              </h2>
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.75]">
                Situated on a residential street at{" "}
                <strong className="font-medium text-[#232923]">
                  {propertyDetails.address}
                </strong>
                , L&apos;Escale Vanille lies just 500 metres from Tahiti-Faa&apos;a
                International Airport, with direct road connections toward
                Papeete and coastal landmarks across the island.
              </p>

              <div className="space-y-2.5 pt-1 font-button text-sm sm:text-[15px] text-[#232923]">
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <span>{propertyDetails.address}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone
                    className="w-4 h-4 text-[#263E32] shrink-0"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <a
                    href={`tel:${propertyDetails.phoneRaw}`}
                    className="hover:text-[#263E32] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                  >
                    {propertyDetails.phone}
                  </a>
                </div>
                <div className="flex items-center gap-2.5">
                  <MessageCircle
                    className="w-4 h-4 text-[#263E32] shrink-0"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <a
                    href={propertyDetails.whatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#263E32] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                  >
                    WhatsApp: {propertyDetails.phone}
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                <a
                  href={propertyDetails.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span>Get Directions</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
                <Link
                  href="/experiences"
                  className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span>Explore Nearby Attractions</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <AboutLocationMap
                address={propertyDetails.address}
                directionsUrl={propertyDetails.googleMapsDirectionsUrl}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 7. Verified Property Information */}
      <section
        aria-labelledby="property-info-heading"
        className="bg-[#F8F5EE] border-y border-[#E6D4B7]/60 py-14 md:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="max-w-[720px] mb-8 md:mb-10">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              AT A GLANCE
            </p>
            <h2
              id="property-info-heading"
              className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
            >
              Property Information
            </h2>
          </div>

          <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6 border-t border-[#E6D4B7]/80 pt-7">
            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Official Property Name
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {propertyDetails.name}
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Location
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                Fa&apos;a&apos;ā, Tahiti, French Polynesia
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Street Address
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {propertyDetails.address}
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Accommodation Type &amp; Licence
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {propertyDetails.propertyType}
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Available Apartments
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {apartmentSummary}
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 pb-5">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Check-in &amp; Check-out
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {propertyDetails.checkIn}
              </dd>
            </div>

            <div className="border-b border-[#E6D4B7]/55 md:border-b-0 pb-5 md:pb-0">
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Languages Spoken
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923]">
                {propertyDetails.languages}
              </dd>
            </div>

            <div>
              <dt className="font-button text-xs uppercase tracking-[0.16em] text-[#62685F] font-medium mb-1.5">
                Phone &amp; WhatsApp
              </dt>
              <dd className="font-button text-[15px] sm:text-base text-[#232923] flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={`tel:${propertyDetails.phoneRaw}`}
                  className="text-[#263E32] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  {propertyDetails.phone}
                </a>
                <a
                  href={propertyDetails.whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-[#62685F] hover:text-[#263E32] underline underline-offset-4 decoration-[#62685F]/40 hover:decoration-[#263E32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Message on WhatsApp
                </a>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 8. Compact Gallery Preview */}
      <section
        aria-labelledby="gallery-preview-heading"
        className="bg-white py-14 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8 md:mb-10">
            <div>
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                PHOTO GALLERY
              </p>
              <h2
                id="gallery-preview-heading"
                className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12]"
              >
                A Glimpse of L&apos;Escale Vanille
              </h2>
            </div>

            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
            >
              <span>Discover Our Full Gallery</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 md:gap-6">
            {galleryPreview.map((photo) => (
              <Link
                key={photo.src}
                href="/gallery"
                className="group relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-[#F8F5EE] block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2"
              >
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Final Accommodation CTA */}
      <section
        aria-labelledby="about-cta-heading"
        className="bg-[#E6D4B7] py-14 md:py-20"
      >
        <div className="max-w-[740px] mx-auto px-5 sm:px-6 text-center">
          <h2
            id="about-cta-heading"
            className="font-display text-[32px] sm:text-[42px] lg:text-[48px] text-[#263E32] font-normal leading-[1.12] mb-3"
          >
            Your Peaceful Tahiti Stay Awaits
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#263E32]/85 leading-[1.65] mb-7 max-w-xl mx-auto">
            Check availability for our self-catering apartments in Fa&apos;a&apos;ā,
            just 500 metres from Tahiti-Faa&apos;a Airport.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
            <RoomBookingButton
              label="Enquire About Your Stay"
              variant="primary"
              className="w-full sm:w-auto min-h-[48px] focus-visible:ring-offset-[#E6D4B7]"
            />
            <Link
              href="/rooms"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/55 hover:border-[#263E32] hover:bg-[#263E32]/8 px-7 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E6D4B7]"
            >
              Explore Apartments
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

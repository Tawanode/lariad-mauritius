import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Users,
  BedDouble,
  Home,
  UtensilsCrossed,
  Trees,
  Wifi,
  Sparkles,
  Car,
  ShieldCheck,
  Clock,
  Plane,
  CalendarCheck,
  FileText,
  MapPin,
  Phone,
  MessageCircle,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { rooms, propertyDetails } from "@/data/content";
import RoomGallery, { type GalleryImageItem } from "@/components/rooms/RoomGallery";
import RoomBookingButton from "@/components/rooms/RoomBookingButton";
import RoomsFAQ from "@/components/rooms/RoomsFAQ";

const STUDIO_GALLERY: GalleryImageItem[] = [
  {
    src: "/images/secret_bay_double_room.jpg",
    alt: "Bright Self-Catering Studio Apartment with double bed, air conditioning, and garden outlook at L'Escale Vanille",
  },
  {
    src: "/images/secret_bay_kitchen.jpg",
    alt: "Private kitchenette inside the Self-Catering Studio Apartment equipped for simple meals",
  },
  {
    src: "/images/secret_bay_bathroom.jpg",
    alt: "Private en-suite bathroom with hot-water shower and fresh towels in the Studio Apartment",
  },
];

const ONE_BEDROOM_GALLERY: GalleryImageItem[] = [
  {
    src: "/images/secret_bay_family_room.jpg",
    alt: "One-Bedroom Holiday Apartment featuring one double bed and two sofa beds for families or small groups",
  },
  {
    src: "/images/secret_bay_balcony.jpg",
    alt: "Covered outdoor terrace walkway outside the One-Bedroom Holiday Apartment surrounded by tropical foliage",
  },
  {
    src: "/images/secret_bay_garden.jpg",
    alt: "Peaceful tropical garden and shaded outdoor seating area accessible from the One-Bedroom Holiday Apartment",
  },
];

const FACILITY_CATEGORIES = [
  {
    title: "Self-Catering Facilities",
    icon: UtensilsCrossed,
    items: [
      "Private kitchenette inside every apartment",
      "Equipped for simple meals and refreshments",
      "Dedicated dining and preparation space",
    ],
  },
  {
    title: "Garden & Outdoor Areas",
    icon: Trees,
    items: [
      "Shared tropical garden with palm trees",
      "Shaded outdoor seating and lounging spaces",
      "Designated outdoor smoking areas",
    ],
  },
  {
    title: "Connectivity & Parking",
    icon: Wifi,
    items: [
      "Complimentary high-speed Wi-Fi throughout",
      "Free private on-site parking for guest vehicles",
      "Dedicated on-site bicycle parking",
    ],
  },
  {
    title: "Guest Services",
    icon: Sparkles,
    items: [
      "Weekly housekeeping for longer stays",
      "Private and express check-in/check-out on request",
      "Local Tahiti & Moorea excursion recommendations",
    ],
  },
  {
    title: "Transport Assistance",
    icon: Car,
    items: [
      "Airport shuttle to/from Tahiti-Faa'a Airport (500 m) arranged on request",
      "Car and scooter rental assistance via local providers",
      "Direct arrival guidance from hosts Francky and Tevahine",
    ],
  },
  {
    title: "Property Security",
    icon: ShieldCheck,
    items: [
      "24/7 CCTV surveillance in exterior and common areas",
      "Secure private key access for each apartment",
      "Calm residential setting away from main road traffic",
    ],
  },
];

export default function RoomsContent() {
  const studioRoom = rooms.find((r) => r.id === "studio-apartment") ?? rooms[0];
  const oneBedroomRoom =
    rooms.find((r) => r.id === "one-bedroom-apartment") ?? rooms[1];

  const comparisonRows = [
    {
      feature: "Guest Capacity",
      studio: studioRoom.capacity,
      oneBedroom: oneBedroomRoom.capacity,
    },
    {
      feature: "Accommodation Layout",
      studio: studioRoom.size,
      oneBedroom: oneBedroomRoom.size,
    },
    {
      feature: "Bed Configuration",
      studio: studioRoom.bedConfig,
      oneBedroom: oneBedroomRoom.bedConfig,
    },
    {
      feature: "Private Bathroom",
      studio: "Private bathroom with shower",
      oneBedroom: "Private bathroom with bath/shower",
    },
    {
      feature: "Self-Catering Facilities",
      studio: "Private kitchenette",
      oneBedroom: "Private kitchenette",
    },
    {
      feature: "Air Conditioning",
      studio: "Included",
      oneBedroom: "Included",
    },
    {
      feature: "Free High-Speed Wi-Fi",
      studio: "Included",
      oneBedroom: "Included",
    },
    {
      feature: "Recommended For",
      studio: "Solo travellers, couples & overnight transit",
      oneBedroom: "Families & small groups up to 4 guests",
    },
  ];

  return (
    <div className="flex flex-col w-full bg-[#F8F5EE]">
      {/* 1. Compact Photographic Hero */}
      <section className="relative h-[40vh] min-h-[300px] sm:h-[46vh] lg:h-[52vh] max-h-[540px] flex items-center justify-center overflow-hidden bg-[#14231C]">
        <Image
          src="/images/secret_bay_double_room.jpg"
          alt="Self-catering apartment interior at L'Escale Vanille in Fa'a'ā, Tahiti"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        {/* Subtle dark forest-green gradient overlay for legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#14231C]/65 via-[#14231C]/40 to-[#14231C]/65"
        />

        <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-6 md:px-8 text-center pt-12 sm:pt-14">
          <h1 className="font-display text-[36px] min-[390px]:text-[40px] sm:text-[54px] lg:text-[66px] text-[#F8F5EE] font-normal leading-[1.08] tracking-[-0.01em] mb-3.5 sm:mb-4 drop-shadow-[0_2px_14px_rgba(0,0,0,0.3)] text-balance">
            Self-Catering Apartments in Tahiti
          </h1>
          <p className="font-button text-[15px] sm:text-base md:text-lg text-[#F8F5EE]/92 font-light leading-relaxed max-w-xl mx-auto drop-shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            Comfortable independent stays, just 500 metres from Tahiti-Faa&apos;a Airport.
          </p>
        </div>
      </section>

      {/* 2. Semantic Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="bg-[#F8F5EE] border-b border-[#E6D4B7]/60 py-3.5"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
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
              <span
                aria-current="page"
                className="font-medium text-[#263E32]"
              >
                Rooms &amp; Accommodation
              </span>
            </li>
          </ol>
        </div>
      </nav>

      {/* 3. Studio Apartment Showcase */}
      <section
        id={studioRoom.id}
        aria-labelledby="studio-heading"
        className="scroll-mt-24 bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            {/* Gallery Left (~55% / 7 cols) */}
            <div className="lg:col-span-7">
              <RoomGallery
                images={STUDIO_GALLERY}
                roomName={studioRoom.name}
              />
            </div>

            {/* Room Details Right (~45% / 5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <h2
                id="studio-heading"
                className="font-display text-[28px] sm:text-[36px] lg:text-[42px] text-[#232923] font-normal leading-[1.15]"
              >
                {studioRoom.name}
              </h2>

              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
                Designed for solo travellers, couples, and overnight transit guests seeking calm studio accommodation in Tahiti, this sunlit space pairs restful privacy with practical self-catering amenities. Enjoy quiet nights just steps from lush island greenery while staying effortlessly close to Tahiti-Faa&apos;a Airport.
              </p>

              {/* Specifications */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E6D4B7]/70">
                <div className="flex items-start gap-2.5">
                  <Users
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Capacity
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {studioRoom.capacity}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Home
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Layout
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {studioRoom.size}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <BedDouble
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Bedding
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {studioRoom.bedConfig}
                    </span>
                  </div>
                </div>
              </div>

              {/* Amenities */}
              <div>
                <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal mb-3">
                  Room Features &amp; Amenities
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {studioRoom.amenities
                    .filter((item) => !item.toLowerCase().includes("double bed"))
                    .map((amenity) => (
                      <li
                        key={amenity}
                        className="flex items-start gap-2 font-button text-[13px] sm:text-sm text-[#62685F]"
                      >
                        <Check
                          className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{amenity}</span>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Booking Action */}
              <div className="pt-2">
                <RoomBookingButton
                  label="Check Studio Availability"
                  roomSelection="Self-Catering Studio Apartment (Sleeps 2)"
                  className="w-full sm:w-auto"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. One-Bedroom Holiday Apartment Showcase */}
      <section
        id={oneBedroomRoom.id}
        aria-labelledby="one-bedroom-heading"
        className="scroll-mt-24 bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            {/* Gallery Right on desktop, ALWAYS first on mobile */}
            <div className="lg:col-span-7 lg:order-2">
              <RoomGallery
                images={ONE_BEDROOM_GALLERY}
                roomName={oneBedroomRoom.name}
              />
            </div>

            {/* Room Details Left on desktop */}
            <div className="lg:col-span-5 lg:order-1 flex flex-col gap-5">
              <h2
                id="one-bedroom-heading"
                className="font-display text-[28px] sm:text-[36px] lg:text-[42px] text-[#232923] font-normal leading-[1.15]"
              >
                {oneBedroomRoom.name}
              </h2>

              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
                Thoughtfully proportioned for families and small groups visiting French Polynesia, our one-bedroom holiday apartment accommodates up to four guests near Tahiti Airport. With a generous sleeping layout, private bath/shower bathroom, and independent kitchenette, it offers extra breathing room for multi-day island stays in Fa&apos;a&apos;ā.
              </p>

              {/* Specifications — zero truncation */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E6D4B7]/70">
                <div className="flex items-start gap-2.5">
                  <Users
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Capacity
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {oneBedroomRoom.capacity}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Home
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Layout
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {oneBedroomRoom.size}
                    </span>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <BedDouble
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <div>
                    <span className="block font-button text-[11px] uppercase tracking-wider text-[#62685F]">
                      Bedding
                    </span>
                    <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923]">
                      {oneBedroomRoom.bedConfig}
                    </span>
                  </div>
                </div>
              </div>

              {/* Amenities */}
              <div>
                <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal mb-3">
                  Room Features &amp; Amenities
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {oneBedroomRoom.amenities
                    .filter((item) => !item.toLowerCase().includes("sofa beds"))
                    .map((amenity) => (
                      <li
                        key={amenity}
                        className="flex items-start gap-2 font-button text-[13px] sm:text-sm text-[#62685F]"
                      >
                        <Check
                          className="w-4 h-4 text-[#263E32] shrink-0 mt-0.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{amenity}</span>
                      </li>
                    ))}
                </ul>
              </div>

              {/* Booking Action */}
              <div className="pt-2">
                <RoomBookingButton
                  label="Check Apartment Availability"
                  roomSelection="One-Bedroom Holiday Apartment (Sleeps 4)"
                  className="w-full sm:w-auto"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Apartment Comparison Section */}
      <section
        id="compare-apartments"
        aria-labelledby="compare-heading"
        className="scroll-mt-24 bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1060px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <h2
              id="compare-heading"
              className="font-display text-[30px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Which Apartment Is Right for You?
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Compare apartment layouts, sleeping capacity, and facilities side by side before selecting your stay.
            </p>
          </div>

          {/* Desktop & Tablet Semantic Table */}
          <div className="hidden md:block border border-[#E6D4B7]/70 rounded-[6px] overflow-hidden">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-[#263E32] text-[#F8F5EE]">
                  <th
                    scope="col"
                    className="py-4 px-6 font-button text-xs uppercase tracking-[0.16em] font-semibold w-[32%]"
                  >
                    Accommodation Features
                  </th>
                  <th
                    scope="col"
                    className="py-4 px-6 font-display text-2xl font-normal w-[34%]"
                  >
                    {studioRoom.name}
                  </th>
                  <th
                    scope="col"
                    className="py-4 px-6 font-display text-2xl font-normal w-[34%]"
                  >
                    {oneBedroomRoom.name}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6D4B7]/60 font-button text-sm">
                {comparisonRows.map((row, idx) => (
                  <tr
                    key={row.feature}
                    className={idx % 2 === 1 ? "bg-[#F8F5EE]/65" : "bg-white"}
                  >
                    <th
                      scope="row"
                      className="py-4 px-6 font-medium text-[#232923]"
                    >
                      {row.feature}
                    </th>
                    <td className="py-4 px-6 text-[#62685F]">{row.studio}</td>
                    <td className="py-4 px-6 text-[#62685F]">
                      {row.oneBedroom}
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#F8F5EE]">
                  <th scope="row" className="py-5 px-6 font-medium text-[#232923]">
                    Direct Enquiry
                  </th>
                  <td className="py-5 px-6">
                    <RoomBookingButton
                      label="Check Studio Availability"
                      roomSelection="Self-Catering Studio Apartment (Sleeps 2)"
                      className="px-5 py-2.5 text-[11px]"
                    />
                  </td>
                  <td className="py-5 px-6">
                    <RoomBookingButton
                      label="Check Apartment Availability"
                      roomSelection="One-Bedroom Holiday Apartment (Sleeps 4)"
                      className="px-5 py-2.5 text-[11px]"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Mobile Structured Comparison Summaries */}
          <div className="md:hidden space-y-5">
            {[
              {
                room: studioRoom,
                buttonLabel: "Check Studio Availability",
                selection: "Self-Catering Studio Apartment (Sleeps 2)",
                getVal: (r: (typeof comparisonRows)[number]) => r.studio,
              },
              {
                room: oneBedroomRoom,
                buttonLabel: "Check Apartment Availability",
                selection: "One-Bedroom Holiday Apartment (Sleeps 4)",
                getVal: (r: (typeof comparisonRows)[number]) => r.oneBedroom,
              },
            ].map(({ room, buttonLabel, selection, getVal }) => (
              <div
                key={room.id}
                className="border border-[#E6D4B7]/75 rounded-[6px] overflow-hidden bg-white"
              >
                <div className="bg-[#263E32] text-[#F8F5EE] px-5 py-4">
                  <h3 className="font-display text-2xl font-normal">
                    {room.name}
                  </h3>
                </div>
                <dl className="divide-y divide-[#E6D4B7]/55 px-5 font-button text-sm">
                  {comparisonRows.map((row) => (
                    <div
                      key={row.feature}
                      className="py-3 flex flex-col gap-0.5"
                    >
                      <dt className="text-xs uppercase tracking-wider text-[#62685F]">
                        {row.feature}
                      </dt>
                      <dd className="font-medium text-[#232923]">
                        {getVal(row)}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="p-5 bg-[#F8F5EE]/70 border-t border-[#E6D4B7]/55">
                  <RoomBookingButton
                    label={buttonLabel}
                    roomSelection={selection}
                    className="w-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Facilities & Amenities */}
      <section
        id="amenities"
        aria-labelledby="facilities-heading"
        className="scroll-mt-24 bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
            <h2
              id="facilities-heading"
              className="font-display text-[30px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Facilities for a Comfortable Stay in Tahiti
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Practical amenities across our private apartments and shared garden grounds in Fa&apos;a&apos;ā.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FACILITY_CATEGORIES.map((category) => {
              const Icon = category.icon;
              return (
                <div
                  key={category.title}
                  className="bg-white border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 flex flex-col gap-4"
                >
                  <Icon
                    className="w-6 h-6 text-[#263E32] shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal leading-snug">
                    {category.title}
                  </h3>
                  <ul className="space-y-2.5 font-button text-[14px] sm:text-[15px] text-[#62685F] leading-relaxed">
                    {category.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Guest Stay Information */}
      <section
        aria-labelledby="stay-info-heading"
        className="bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1060px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <h2
              id="stay-info-heading"
              className="font-display text-[30px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Plan Your Stay at L&apos;Escale Vanille
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Review key arrival, location, and reservation details ahead of your trip to Tahiti.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Arrival & Departure */}
            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Clock
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Arrival &amp; Departure
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Check-in and check-out are flexible and arranged on request directly with hosts Francky and Tevahine, helping align arrivals and departures with your flight schedule.
              </p>
              <Link
                href="/contact"
                className="inline-block font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
              >
                Coordinate your arrival time
              </Link>
            </div>

            {/* Airport Access */}
            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Plane
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Airport Access
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Located at {propertyDetails.address} &mdash; 500 metres (about a 7-minute walk) from Tahiti-Faa&apos;a International Airport. Airport shuttle arrangements are available on request.
              </p>
              <a
                href={propertyDetails.googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
              >
                Get Directions
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            {/* Direct Enquiries */}
            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <CalendarCheck
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Direct Booking Enquiries
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Availability requests are submitted directly to the property via our reservation enquiry form or via WhatsApp and phone at{" "}
                <a
                  href={`tel:${propertyDetails.phoneRaw}`}
                  className="text-[#263E32] font-medium underline underline-offset-2"
                >
                  {propertyDetails.phone}
                </a>
                .
              </p>
              <Link
                href="/contact"
                className="inline-block font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
              >
                Open Contact &amp; Enquiry Form
              </Link>
            </div>

            {/* House Rules & Policies */}
            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <FileText
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                House Rules &amp; Stay Policies
              </h3>
              <ul className="space-y-1.5 font-button text-[14px] text-[#62685F]">
                <li>• No minimum age for check-in</li>
                <li>• Non-smoking apartments (designated outdoor areas)</li>
                <li>• Strictly no bachelor/bachelorette or loud parties</li>
                <li>• Pets allowed upon request (additional charges may apply)</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 9. Rooms FAQ */}
      <section
        aria-labelledby="rooms-faq-heading"
        className="bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <RoomsFAQ />
      </section>

      {/* 10. Final Rooms CTA */}
      <section
        aria-labelledby="rooms-final-cta-heading"
        className="bg-[#263E32] py-16 md:py-24 border-b border-[#E6D4B7]/15"
      >
        <div className="max-w-[760px] mx-auto px-6 text-center">
          <h2
            id="rooms-final-cta-heading"
            className="font-display text-[34px] sm:text-[48px] lg:text-[56px] text-[#F8F5EE] font-normal leading-[1.1] tracking-[-0.01em] mb-4"
          >
            Find Your Perfect Tahiti Stay
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#F8F5EE]/85 leading-[1.7] max-w-xl mx-auto mb-8">
            Select your preferred apartment and check availability for your travel dates in Fa&apos;a&apos;ā.
          </p>

          <div className="flex justify-center mb-8">
            <RoomBookingButton
              label="Check Availability"
              variant="vanilla"
              className="w-full sm:w-auto px-10 py-4"
            />
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-3 sm:gap-5 font-button text-xs sm:text-sm text-[#F8F5EE]/85">
            <a
              href={`tel:${propertyDetails.phoneRaw}`}
              className="inline-flex items-center gap-1.5 hover:text-[#E6D4B7] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#E6D4B7]" aria-hidden="true" />
              <span>{propertyDetails.phone}</span>
            </a>
            <span className="hidden sm:inline text-[#E6D4B7]/40" aria-hidden="true">
              ·
            </span>
            <a
              href={propertyDetails.whatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#E6D4B7] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#E6D4B7]" aria-hidden="true" />
              <span>WhatsApp Reservations</span>
            </a>
            <span className="hidden sm:inline text-[#E6D4B7]/40" aria-hidden="true">
              ·
            </span>
            <a
              href={propertyDetails.googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-[#E6D4B7] transition-colors"
            >
              <MapPin className="w-4 h-4 text-[#E6D4B7]" aria-hidden="true" />
              <span>Get Directions</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <span className="hidden sm:inline text-[#E6D4B7]/40" aria-hidden="true">
              ·
            </span>
            <Link
              href="/contact"
              className="hover:text-[#E6D4B7] underline underline-offset-4 transition-colors"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

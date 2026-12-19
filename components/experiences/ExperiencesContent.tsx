import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  ExternalLink,
  Plane,
  Car,
  Moon,
  Compass,
  MapPin,
} from "lucide-react";
import { experiences, propertyDetails } from "@/data/content";
import WeatherWidget from "@/components/experiences/WeatherWidget";
import NearbyMapOverview from "@/components/experiences/NearbyMapOverview";
import ExperiencesFAQ from "@/components/experiences/ExperiencesFAQ";
import RoomBookingButton from "@/components/rooms/RoomBookingButton";

const ATTRACTION_DETAILS: Record<
  string,
  { extendedDescription: string; mapQuery: string; alt: string; accessNote?: string }
> = {
  "papeete-town-center": {
    extendedDescription:
      "Tahiti's harbourside capital blends Polynesian everyday life with walkable waterfront promenades, cafés, marinas, and independent eateries. Easy to reach from Fa'a'ā, Papeete is ideal for an afternoon stroll or evening meal by the sea.",
    mapQuery: "Papeete Town Center, Tahiti, French Polynesia",
    alt: "Papeete town waterfront and marina framed by green volcanic hills in Tahiti",
  },
  "marche-de-papeete": {
    extendedDescription:
      "The lively covered central market gathers local growers, artisans, and craftspeople under one roof. Browse tropical fruit, fresh seafood, Tahitian vanilla, black pearls, pareos, and woven handicrafts in the heart of Papeete.",
    mapQuery: "Marché de Papeete, Tahiti, French Polynesia",
    alt: "Vendors and visitors inside Marché de Papeete browsing fresh produce and local crafts",
  },
  "vaima-shopping-center": {
    extendedDescription:
      "A convenient shopping arcade in central Papeete bringing together boutiques, everyday essentials, cafés, and duty-free shops. Useful for picking up travel supplies or browsing Polynesian pearls and keepsakes.",
    mapQuery: "Centre Vaima, Papeete, Tahiti, French Polynesia",
    alt: "Vaima Shopping Center arcade with shops and cafés in central Papeete, Tahiti",
  },
  "point-venus": {
    extendedDescription:
      "Located on Tahiti's north-east coast in Mahina, Point Venus pairs a historic white lighthouse and headland park with a sweeping volcanic black-sand beach and calm coastal views.",
    mapQuery: "Pointe Vénus, Mahina, Tahiti, French Polynesia",
    alt: "Historic lighthouse overlooking the black sand beach and turquoise bay at Point Venus, Mahina, Tahiti",
  },
  "fautaua-waterfall": {
    extendedDescription:
      "One of Tahiti's dramatic interior hikes winds through a lush volcanic valley toward a soaring cascade. Because trail access and conditions depend on weather and local management, check current rules before setting out.",
    mapQuery: "Cascade de Fautaua, Tahiti, French Polynesia",
    alt: "Fautaua Waterfall plunging down a lush green volcanic cliffside in Tahiti",
    accessNote: "Independent hike — verify local trail access and weather before visiting.",
  },
};

const FEATURED_EXPERIENCES = [
  {
    title: "Beaches & Coastline",
    image: "/images/pointe_venus.webp",
    alt: "Point Venus coastline and black-sand beach on Tahiti's north-east shore",
    description:
      "From the calm west-coast waters around Fa'a'ā to the storied black-sand shore at Point Venus in Mahina, Tahiti's coastline invites relaxed shoreline walks, coastal views, and unhurried sunsets. Bringing light footwear and sun protection helps you explore volcanic bays comfortably at your own pace before returning to the quiet garden at L'Escale Vanille.",
    href: "#nearby-overview",
    linkLabel: "View coastal distances on the map",
    reverse: false,
  },
  {
    title: "Culture & Local Life",
    image: "/images/marche_papeete.webp",
    alt: "Inside Marché de Papeete, a centre of Polynesian crafts and local produce in Tahiti",
    description:
      "Everyday Tahitian culture comes alive in Papeete, just a short drive from our door. Wander the colourful stalls of Marché de Papeete for woven pandanus, vanilla pods, and black pearls, then pause along the town waterfront to observe harbour life, local boutiques, and island hospitality rooted in French Polynesian traditions.",
    href: "#culture-dining",
    linkLabel: "Explore food, markets & shopping",
    reverse: true,
  },
  {
    title: "Nature & Adventure",
    image: "/images/fautaua_waterfall.webp",
    alt: "Lush volcanic valley leading to Fautaua Waterfall in Tahiti, French Polynesia",
    description:
      "Beyond the shoreline, Tahiti's rugged volcanic interior opens into emerald ridges and cascading valleys such as Fautaua Waterfall. Whether admiring mountain silhouettes from the coast or planning an independent valley hike, always check local trail conditions, access requirements, and tropical weather forecasts before heading inland.",
    href: "#itineraries",
    linkLabel: "See suggested island itineraries",
    reverse: false,
  },
];

const ITINERARIES = [
  {
    title: "A Short Tahiti Stopover",
    theme: "Rest & Airport Convenience",
    image: "/images/tahiti_faaa_airport.webp",
    alt: "Aerial view of Tahiti-Faa'a International Airport and lagoon coastline",
    intro:
      "Ideal when pausing between international or inter-island flights with only part of a day available.",
    stops: [
      "Settle in quickly — 500 m from Tahiti-Faa'a International Airport",
      "Unwind in the quiet tropical garden at L'Escale Vanille",
      "Optional short visit to Papeete waterfront if flight buffer allows",
    ],
    note: "Always allow generous time for airport procedures and traffic before departing for your flight.",
  },
  {
    title: "One Day in Tahiti",
    theme: "Markets, Waterfront & Heritage",
    image: "/images/papeete_town_marina.webp",
    alt: "Papeete waterfront and marina framed by lush mountain peaks",
    intro:
      "A balanced introduction to the capital and north-east coast starting from your Fa'a'ā base.",
    stops: [
      "Morning browse at Marché de Papeete for produce and crafts",
      "Walk Papeete Town Center and Vaima Shopping Center",
      "Afternoon drive to Point Venus lighthouse and black-sand beach",
    ],
    note: "Independent exploration by rental car, scooter, or taxi; itineraries are not property-run tours.",
  },
  {
    title: "A Longer Island Escape",
    theme: "Nature, Coast & Slow Living",
    image: "/images/fautaua_waterfall.webp",
    alt: "Scenic volcanic valley and Fautaua Waterfall in Tahiti",
    intro:
      "With several unhurried days, mix inland scenery with Papeete's culinary and cultural corners.",
    stops: [
      "Dedicated morning for Fautaua Waterfall (verify trail rules first)",
      "Return visits to Papeete markets for self-catering ingredients",
      "Ask Francky and Tevahine for local tips on Tahiti & Moorea",
    ],
    note: "Weather and trail access conditions can change quickly in Tahiti's volcanic valleys.",
  },
];

const CULTURE_BLOCKS = [
  {
    title: "Taste Local Cuisine",
    image: "/images/papeete_town_marina.webp",
    alt: "Harbourfront cafés and dining district along Papeete's waterfront in Tahiti",
    description:
      "Around Papeete and Fa'a'ā, independent cafés, waterfront eateries, and local food spots showcase fresh island seafood and tropical fruit. Guests staying in our self-catering apartments can also bring fresh market finds back to prepare simple meals in their private kitchenette.",
    href: "#attractions",
    linkLabel: "View Papeete Town Center",
  },
  {
    title: "Explore Local Markets",
    image: "/images/marche_papeete.webp",
    alt: "Local produce, vanilla, and handicrafts inside Marché de Papeete",
    description:
      "Marché de Papeete is the island's essential gathering place for local growers and artisans. Pick up Tahitian vanilla, tropical produce, pareos, and handcrafted keepsakes while experiencing the warmth and rhythm of daily Polynesian commerce.",
    href: "#nearby-overview",
    linkLabel: "Locate Marché de Papeete",
  },
  {
    title: "Discover Papeete",
    image: "/images/vaima_shopping.webp",
    alt: "Boutiques and cafés along Vaima Shopping Center in Papeete, Tahiti",
    description:
      "From everyday travel essentials and pharmacies to duty-free boutiques and pearl shops at Vaima Shopping Center, central Papeete offers practical conveniences roughly 7 km from L'Escale Vanille, paired with relaxed waterfront streets to explore on foot.",
    href: "#attractions",
    linkLabel: "Browse nearby attractions",
  },
];

export default function ExperiencesContent() {
  const destinationAttractions = experiences.filter(
    (e) => e.id !== "tahiti-faa-a-airport"
  );

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      {/* 1. Editorial Hero & Breadcrumb */}
      <section className="bg-[#F8F5EE] pt-24 sm:pt-28 pb-12 md:pb-20 lg:pb-24">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          {/* Compact Breadcrumb */}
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
                  Island Experiences
                </span>
              </li>
            </ol>
          </nav>

          {/* 2-Column Editorial Intro */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
                DISCOVER FRENCH POLYNESIA
              </p>
              <h1 className="font-display text-[38px] min-[390px]:text-[42px] sm:text-[52px] lg:text-[64px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em]">
                Experience the Beauty of Tahiti
              </h1>
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
                From lively markets and waterfront dining in Papeete to black-sand coastlines and lush volcanic valleys, Tahiti blends warm Polynesian culture with dramatic natural landscapes. Based quietly in Fa&apos;a&apos;ā, L&apos;Escale Vanille places you close to the island&apos;s everyday sights while offering a restful base near the airport.
              </p>

              <div className="pt-1">
                <WeatherWidget />
              </div>

              <div className="pt-1">
                <a
                  href="#attractions"
                  className="font-button text-sm font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-1 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Explore the Island
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30">
                <Image
                  src="/images/pointe_venus.webp"
                  alt="Point Venus lighthouse and black-sand beach along Tahiti's north-east coast, French Polynesia"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 55vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Explore Tahiti From Our Doorstep (5 Destination Cards — Airport moved to Section 4) */}
      <section
        id="attractions"
        aria-labelledby="attractions-heading"
        className="scroll-mt-24 bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
            <h2
              id="attractions-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Explore Tahiti From Our Doorstep
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Discover local culture, coastal scenery, volcanic nature, and Papeete shopping and dining from your base in Fa&apos;a&apos;ā. All listings below are independent attractions rather than property-operated tours.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
            {destinationAttractions.map((exp) => {
              const detail = ATTRACTION_DETAILS[exp.id];
              const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                detail?.mapQuery ?? `${exp.title}, Tahiti, French Polynesia`
              )}`;

              return (
                <article key={exp.id} className="group flex flex-col">
                  <div className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#F8F5EE] mb-4">
                    <Image
                      src={exp.image}
                      alt={detail?.alt ?? `${exp.title} in Tahiti, French Polynesia`}
                      fill
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                  </div>

                  <p className="font-button text-[11px] uppercase tracking-[0.18em] text-[#263E32] font-medium mb-1.5">
                    {exp.type}
                  </p>

                  <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal leading-[1.2] mb-2">
                    {exp.title}
                  </h3>

                  <p className="font-button text-[15px] text-[#62685F] leading-[1.68] font-normal mb-3">
                    {detail?.extendedDescription ?? exp.description}
                  </p>

                  {detail?.accessNote && (
                    <p className="font-button text-xs text-[#263E32] bg-[#F8F5EE] border border-[#E6D4B7]/70 rounded-[4px] px-3 py-2 mb-3">
                      {detail.accessNote}
                    </p>
                  )}

                  <div className="mt-auto pt-3 border-t border-[#E6D4B7]/55 flex flex-wrap items-center justify-between gap-2 text-xs font-button">
                    <span className="inline-flex items-center gap-1.5 text-[#232923] font-medium">
                      <Clock
                        className="w-3.5 h-3.5 text-[#263E32] shrink-0"
                        aria-hidden="true"
                      />
                      {exp.distance}
                    </span>
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#263E32] font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                    >
                      Directions
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Discover the Island's Experiences (Alternating Editorial) */}
      <section
        aria-labelledby="featured-experiences-heading"
        className="bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 md:mb-16">
            <h2
              id="featured-experiences-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Discover the Island&apos;s Experiences
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Three distinct sides of Tahiti you can explore independently during your stay in French Polynesia.
            </p>
          </div>

          <div className="space-y-14 lg:space-y-20">
            {FEATURED_EXPERIENCES.map((item) => (
              <article
                key={item.title}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-14 items-center"
              >
                {/* Always image first on mobile */}
                <div
                  className={`lg:col-span-6 ${
                    item.reverse ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="relative w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      fill
                      loading="lazy"
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                </div>

                <div
                  className={`lg:col-span-6 space-y-4 ${
                    item.reverse ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <h3 className="font-display text-[28px] sm:text-[34px] text-[#232923] font-normal leading-[1.18]">
                    {item.title}
                  </h3>
                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.72] font-normal">
                    {item.description}
                  </p>
                  <div className="pt-1">
                    <a
                      href={item.href}
                      className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                    >
                      {item.linkLabel}
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Airport Access & Transportation */}
      <section
        id="airport-access"
        aria-labelledby="airport-access-heading"
        className="scroll-mt-24 bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1060px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <h2
              id="airport-access-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Your Gateway to Tahiti
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Situated in Fa&apos;a&apos;ā approximately 500 metres from Tahiti-Faa&apos;a International Airport, L&apos;Escale Vanille simplifies airport arrivals, overnight transit stays, and onward travel across the island.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Plane
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Airport Arrival
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                L&apos;Escale Vanille is located at {propertyDetails.address} &mdash; approximately 500 metres (~7-minute walk) from Tahiti-Faa&apos;a International Airport. Airport shuttle assistance can be arranged directly on request with your hosts.
              </p>
            </div>

            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Car
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Local Transportation
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Travellers can explore Tahiti by independent taxi, rental car, or scooter. Hosts Francky and Tevahine offer car and scooter rental assistance, and guests enjoy free private on-site parking and bicycle parking.
              </p>
            </div>

            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Moon
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Overnight &amp; Transit Stays
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Check-in and check-out are flexible and coordinated on request to accommodate flight schedules, early departures, and overnight stopovers in a calm residential setting.
              </p>
            </div>

            <div className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-7 space-y-3">
              <Compass
                className="w-6 h-6 text-[#263E32]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal">
                Onward Travel
              </h3>
              <p className="font-button text-[14px] sm:text-[15px] text-[#62685F] leading-[1.68]">
                Papeete Town Center lies roughly 7 km (~12-minute drive) east of Fa&apos;a&apos;ā. Your hosts gladly share local suggestions for continuing your journey across Tahiti or onward to Moorea.
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 font-button text-sm">
            <a
              href={propertyDetails.googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              Get Directions to Property
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/rooms"
              className="inline-flex items-center gap-1.5 font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
            >
              View Self-Catering Apartments
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Discover What's Nearby (Interactive List + Click-to-Load Map) */}
      <section
        id="nearby-overview"
        aria-labelledby="nearby-overview-heading"
        className="scroll-mt-24 bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <h2
              id="nearby-overview-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Discover What&apos;s Nearby
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Select a landmark below to view its approximate distance from L&apos;Escale Vanille and load the interactive map on request.
            </p>
          </div>

          <NearbyMapOverview />
        </div>
      </section>

      {/* 6. Suggested Tahiti Itineraries */}
      <section
        id="itineraries"
        aria-labelledby="itineraries-heading"
        className="scroll-mt-24 bg-white py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
            <h2
              id="itineraries-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Make the Most of Your Time in Tahiti
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              Flexible ideas for discovering the island whether you have a brief stopover, one full day, or a longer holiday in French Polynesia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {ITINERARIES.map((plan) => (
              <article
                key={plan.title}
                className="flex flex-col bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] overflow-hidden"
              >
                <div className="relative w-full aspect-[4/3] bg-[#E6D4B7]/30">
                  <Image
                    src={plan.image}
                    alt={plan.alt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <div className="p-6 flex flex-col flex-1 gap-3">
                  <p className="font-button text-[11px] uppercase tracking-[0.18em] text-[#263E32] font-medium">
                    {plan.theme}
                  </p>
                  <h3 className="font-display text-[25px] text-[#232923] font-normal leading-snug">
                    {plan.title}
                  </h3>
                  <p className="font-button text-sm text-[#62685F] leading-relaxed">
                    {plan.intro}
                  </p>
                  <ul className="space-y-1.5 pt-2 border-t border-[#E6D4B7]/55 font-button text-[13px] text-[#232923]">
                    {plan.stops.map((stop) => (
                      <li key={stop} className="leading-snug">
                        • {stop}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto pt-3 font-button text-xs text-[#62685F] italic">
                    {plan.note}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Local Food, Shopping & Culture */}
      <section
        id="culture-dining"
        aria-labelledby="culture-heading"
        className="scroll-mt-24 bg-[#F8F5EE] py-12 md:py-20 lg:py-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
            <h2
              id="culture-heading"
              className="font-display text-[30px] sm:text-[42px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Discover the Flavours and Culture of Tahiti
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              An introduction to local food, bustling Polynesian markets, craftsmanship, and everyday conveniences around Papeete and Fa&apos;a&apos;ā.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8">
            {CULTURE_BLOCKS.map((block) => (
              <article key={block.title} className="flex flex-col">
                <div className="relative w-full aspect-[4/5] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 mb-5">
                  <Image
                    src={block.image}
                    alt={block.alt}
                    fill
                    loading="lazy"
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <h3 className="font-display text-[26px] text-[#232923] font-normal leading-snug mb-2">
                  {block.title}
                </h3>
                <p className="font-button text-[15px] text-[#62685F] leading-[1.68] font-normal mb-4">
                  {block.description}
                </p>
                <div className="mt-auto">
                  <a
                    href={block.href}
                    className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5 transition-colors"
                  >
                    {block.linkLabel}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Travel FAQ */}
      <section
        aria-labelledby="travel-faq-heading"
        className="bg-white py-12 md:py-20 lg:py-24"
      >
        <ExperiencesFAQ />
      </section>

      {/* 9. Final Accommodation CTA */}
      <section
        aria-labelledby="experiences-final-cta-heading"
        className="bg-[#263E32] py-16 md:py-24 border-b border-[#E6D4B7]/15"
      >
        <div className="max-w-[760px] mx-auto px-6 text-center">
          <h2
            id="experiences-final-cta-heading"
            className="font-display text-[34px] sm:text-[48px] lg:text-[56px] text-[#F8F5EE] font-normal leading-[1.1] tracking-[-0.01em] mb-4"
          >
            Make Tahiti Your Next Escape
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#F8F5EE]/85 leading-[1.7] max-w-xl mx-auto mb-9">
            Discover the island from your comfortable base at L&apos;Escale Vanille.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-[280px] sm:max-w-none mx-auto">
            <Link
              href="/rooms"
              className="w-full sm:w-auto bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
            >
              Explore Our Apartments
            </Link>
            <RoomBookingButton
              label="Check Availability"
              variant="outline-light"
              className="w-full sm:w-auto h-12 sm:h-auto"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

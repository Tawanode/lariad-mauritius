import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const advantages = [
  {
    title: "Convenient Airport Location",
    description:
      "Set just 500 metres from Tahiti-Faa'a International Airport, our accommodation in Fa'a'ā lets you step off your flight and settle in within minutes—ideal for late arrivals and early island departures.",
    image: "/images/tahiti_faaa_airport.webp",
    alt: "Aerial view of Tahiti-Faa'a International Airport and coastal lagoon near L'Escale Vanille",
    href: "/experiences",
    linkLabel: "Plan Your Arrival",
  },
  {
    title: "Peaceful Island Setting",
    description:
      "Tucked on a calm residential street away from busy road noise, L'Escale Vanille surrounds guests with lush tropical greenery, shaded garden seating, and attentive care from hosts Francky and Tevahine.",
    image: "/images/lescale-vanille-tropical-garden.webp",
    alt: "Lush tropical garden and outdoor seating area at L'Escale Vanille in Tahiti",
    href: "/about",
    linkLabel: "About L'Escale Vanille",
  },
  {
    title: "Comfortable Self-Catering Accommodation",
    description:
      "Every air-conditioned apartment includes a private bathroom, free high-speed Wi-Fi, and a practical kitchenette so you can prepare fresh market produce and enjoy independent holiday living at your own pace.",
    image: "/images/lescale-vanille-kitchenette.webp",
    alt: "Practical self-catering kitchenette and sunlit dining corner inside L'Escale Vanille",
    href: "/rooms",
    linkLabel: "Explore Our Apartments",
  },
];

export default function SharedSpaces() {
  return (
    <section
      aria-labelledby="why-stay-heading"
      className="bg-[#F8F5EE] py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
            COMFORT &amp; CONVENIENCE
          </p>
          <h2
            id="why-stay-heading"
            className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-4"
          >
            Why Stay at L&apos;Escale Vanille?
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
            Thoughtfully designed stays in Fa&apos;a&apos;ā combining immediate airport access, tranquil garden surroundings, and the independence of self-catering apartments.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 lg:gap-8">
          {advantages.map((card) => (
            <article key={card.title} className="group flex flex-col">
              <div className="relative w-full aspect-[4/5] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30">
                <Image
                  src={card.image}
                  alt={card.alt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>

              <h3 className="font-display text-[26px] sm:text-[28px] text-[#232923] font-normal leading-[1.2] mt-5 mb-2.5">
                {card.title}
              </h3>

              <p className="font-button text-[15px] text-[#62685F] leading-[1.68] font-normal mb-4">
                {card.description}
              </p>

              <div className="mt-auto pt-1">
                <Link
                  href={card.href}
                  className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  {card.linkLabel}
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function WelcomeStory() {
  return (
    <section
      aria-labelledby="welcome-heading"
      className="bg-[#F8F5EE] py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[1240px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 lg:gap-16 items-center">
          {/* Written Content */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                FA&apos;A&apos;Ā, TAHITI
              </p>
              <h2
                id="welcome-heading"
                className="font-display text-[32px] sm:text-[40px] lg:text-[50px] text-[#232923] font-normal leading-[1.12] tracking-[-0.01em]"
              >
                Your Home Away from Home in Tahiti
              </h2>
            </div>

            <div className="space-y-4 font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
              <p>
                Tucked along a quiet residential lane in Fa&apos;a&apos;ā, Tahiti, L&apos;Escale Vanille offers self-catering accommodation just 500 metres from Tahiti-Faa&apos;a International Airport. Hosted by Francky and Tevahine, our welcoming holiday apartments pair calm island surroundings with effortless convenience for overnight transit passengers and longer Tahiti stays alike.
              </p>
              <p>
                Each air-conditioned apartment features a private bathroom, a practical kitchenette for simple meals, free Wi-Fi, and access to our peaceful tropical garden and private on-site parking.
              </p>
            </div>

            <div className="pt-2">
              <Link
                href="/about"
                className="font-button text-sm font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-1 inline-flex items-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
              >
                Discover L&apos;Escale Vanille
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Authentic Property Photography */}
          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[4/3] sm:aspect-[4/5] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30">
              <Image
                src="/images/lescale-vanille-terrace-walkway.webp"
                alt="Covered outdoor walkway and tropical greenery at L'Escale Vanille in Fa'a'ā, Tahiti"
                fill
                loading="lazy"
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

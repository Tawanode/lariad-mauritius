import Image from "next/image";
import Link from "next/link";

import { ArrowDown } from "lucide-react";

export default function Hero() {

  return (
    <section className="relative w-full hero-full-height flex flex-col justify-center items-center overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-20 bg-[#263E32]">
      {/* Background image */}
      <div
        className="absolute -inset-y-16 inset-x-0 z-0 pointer-events-none overflow-hidden"
      >
        <Image
          src="/images/hero-5-upscale.jpg"
          alt="L'Escale Vanille boutique retreat in Fa'a'ā, Tahiti"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_center] md:object-center"
        />
        {/* Soft top gradient for transparent navbar legibility */}
        <div className="absolute inset-x-0 top-0 h-32 sm:h-36 bg-gradient-to-b from-[#16241D]/45 via-[#16241D]/15 to-transparent" />
        {/* Subtle localized radial gradient behind the centered copy */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 52% at 50% 50%, rgba(22, 36, 29, 0.44) 0%, rgba(22, 36, 29, 0.16) 52%, transparent 100%)",
          }}
        />
        {/* Gentle bottom edge fade for the scroll arrow */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#16241D]/35 to-transparent" />
      </div>

      {/* Hero Content - Vertically centered, slightly shifted down */}
      <div className="container relative z-10 mx-auto px-5 sm:px-6 md:px-8 text-center max-w-4xl my-auto translate-y-6 sm:translate-y-10 md:translate-y-14">
        {/* Location Label */}
        <div>

        </div>

        {/* Primary H1 Headline */}
        <div>
          <h1 className="font-display text-[38px] min-[375px]:text-[42px] sm:text-6xl md:text-7xl lg:text-[5rem] text-[#F8F5EE] font-normal tracking-[-0.01em] leading-[1.08] mb-5 sm:mb-6 drop-shadow-[0_2px_16px_rgba(0,0,0,0.32)] text-balance max-w-sm sm:max-w-2xl md:max-w-4xl mx-auto">
            Your Peaceful Escape in Tahiti
          </h1>
        </div>

        {/* Subtitle */}
        <div>
          <p className="font-button text-sm min-[375px]:text-[15px] sm:text-base md:text-lg text-[#F8F5EE]/92 font-light leading-relaxed tracking-[0.01em] mb-9 sm:mb-11 max-w-md sm:max-w-xl mx-auto drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)]">

          </p>
        </div>

        {/* Call to action buttons */}
        <div
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full max-w-[280px] sm:max-w-none mx-auto"
        >
          <Link
            href="/booking"
            className="inline-flex items-center justify-center bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] border border-[#E6D4B7] hover:border-[#F8F5EE] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
          >
            Book Your Stay
          </Link>
          <Link
            href="/rooms"
            className="inline-flex items-center justify-center bg-[#263E32]/55 hover:bg-[#263E32]/90 text-[#F8F5EE] hover:text-[#F8F5EE] border border-[#E6D4B7]/80 hover:border-[#E6D4B7] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-medium uppercase tracking-[0.14em] transition-colors duration-300 w-full sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
          >
            Explore Our Rooms
          </Link>
        </div>
      </div>

      {/* Scroll to highlights */}
      <a
        href="#home-highlights"
        aria-label="Scroll down"
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 p-2 text-[#E6D4B7]/90 hover:text-[#F8F5EE] transition-colors cursor-pointer"
      >
        <ArrowDown className="w-5 h-5" strokeWidth={1.25} aria-hidden="true" />
      </a>
    </section>
  );
}

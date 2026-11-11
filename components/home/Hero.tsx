"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBookingModal } from "@/components/global/BookingContext";
import { useRouter } from "next/navigation";

export default function Hero() {
  const router = useRouter();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1000], [0, 240]);
  const opacity = useTransform(scrollY, [0, 450], [1, 0]);
  const { openBookingModal } = useBookingModal();

  return (
    <section className="relative w-full min-h-screen min-h-[100vh] min-h-[100dvh] flex flex-col justify-center items-center overflow-hidden pt-20 pb-12 sm:pt-28 sm:pb-24 bg-deep-charcoal">
      {/* Background Parallax with vertical bleed to prevent edge gaps */}
      <motion.div
        className="absolute -inset-y-16 inset-x-0 z-0 pointer-events-none"
        style={{ y }}
      >
        <div
          className="absolute inset-0 bg-cover bg-[60%_center] md:bg-center bg-no-repeat transition-[background-position] duration-300"
          style={{ backgroundImage: "url('/images/ella_sun_star_exterior.jpg')" }}
        />
        {/* Refined contrast overlays to guarantee readable white text while keeping the mountain scenery vibrant */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/70" />
        <div className="absolute inset-0 bg-black/15" />
      </motion.div>

      {/* Hero Content - Vertically centered */}
      <div className="container relative z-10 mx-auto px-4 sm:px-6 md:px-8 text-center max-w-4xl my-auto">
        {/* Primary H1 Headline */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <h1 className="font-display text-[32px] min-[375px]:text-[35px] min-[390px]:text-[37px] sm:text-5xl md:text-6xl lg:text-[4.25rem] text-white font-medium tracking-tight mb-3.5 sm:mb-5 leading-[1.18] sm:leading-[1.16] drop-shadow-md text-balance max-w-xs min-[375px]:max-w-sm sm:max-w-xl md:max-w-3xl mx-auto">
            Your Peaceful Mountain Stay in Ella
          </h1>
        </motion.div>

        {/* Concise, readable description */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
        >
          <p className="font-sans text-[16px] sm:text-base md:text-lg text-off-white/95 max-w-[340px] sm:max-w-xl md:max-w-2xl mx-auto mb-7 sm:mb-10 font-light leading-relaxed drop-shadow-sm text-pretty">
            Discover the beauty of Ella at Ella Sun Star Guest House. Enjoy a peaceful stay in Sri Lanka&apos;s scenic hill country.
          </p>
        </motion.div>

        {/* Call to action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 max-w-sm sm:max-w-none mx-auto w-full"
        >
          <Button
            onClick={() => {
              openBookingModal();
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("open-booking-modal"));
              }
            }}
            className="bg-coral-accent hover:bg-coral-accent/90 active:bg-coral-accent/95 text-white rounded-full px-8 h-[54px] sm:h-auto sm:py-6 text-base font-button font-semibold shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white/80 w-full sm:w-auto inline-flex items-center justify-center"
          >
            Check Availability
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push('/rooms')}
            className="bg-black/20 hover:bg-white/20 text-white border-white/50 hover:border-white/70 rounded-full px-8 h-[54px] sm:h-auto sm:py-6 text-base font-button font-medium backdrop-blur-sm transition-all duration-200 cursor-pointer active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-white/80 w-full sm:w-auto inline-flex items-center justify-center"
          >
            Explore Our Rooms
          </Button>
        </motion.div>
      </div>

      {/* Bottom subtle grounding overlay */}
      <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-black/40 to-transparent pointer-events-none z-10" />

      {/* Subtle, non-intrusive scroll indicator */}
      <motion.div
        className="absolute bottom-5 sm:bottom-7 left-1/2 -translate-x-1/2 z-20 text-white/80 hidden sm:flex flex-col items-center gap-1.5 pointer-events-none"
        style={{ opacity }}
        animate={{ y: [0, 6, 0] }}
        transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
        aria-hidden="true"
      >
        <span className="font-sans text-[11px] uppercase tracking-[0.2em] font-medium text-white/70">Scroll</span>
        <ChevronDown className="w-4 h-4 opacity-70" />
      </motion.div>
    </section>
  );
}

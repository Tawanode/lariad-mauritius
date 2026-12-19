"use client";

import Image from "next/image";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBookingModal } from "@/components/global/BookingContext";
import { useRouter } from "next/navigation";

export default function Hero() {
  const router = useRouter();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 1000], [0, 180]);
  const opacity = useTransform(scrollY, [0, 300], [1, 0]);
  const { openBookingModal } = useBookingModal();

  return (
    <section className="relative w-full min-h-screen min-h-[100vh] min-h-[100dvh] flex flex-col justify-center items-center overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-20 bg-[#263E32]">
      {/* Background Image with subtle parallax and slow zoom */}
      <motion.div
        className="absolute -inset-y-16 inset-x-0 z-0 pointer-events-none overflow-hidden"
        style={{ y }}
      >
        <Image
          src="/images/secret_bay_exterior.jpg"
          alt="L'Escale Vanille boutique retreat in Fa'a'ā, Tahiti"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[62%_center] md:object-center animate-hero-zoom"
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
      </motion.div>

      {/* Hero Content - Vertically centered */}
      <div className="container relative z-10 mx-auto px-5 sm:px-6 md:px-8 text-center max-w-4xl my-auto">
        {/* Location Label */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
        >

        </motion.div>

        {/* Primary H1 Headline */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <h1 className="font-display text-[38px] min-[375px]:text-[42px] sm:text-6xl md:text-7xl lg:text-[5rem] text-[#F8F5EE] font-normal tracking-[-0.01em] leading-[1.08] mb-5 sm:mb-6 drop-shadow-[0_2px_16px_rgba(0,0,0,0.32)] text-balance max-w-sm sm:max-w-2xl md:max-w-4xl mx-auto">
            Your Peaceful Escape in Tahiti
          </h1>
        </motion.div>

        {/* Subtitle */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-button text-sm min-[375px]:text-[15px] sm:text-base md:text-lg text-[#F8F5EE]/92 font-light leading-relaxed tracking-[0.01em] mb-9 sm:mb-11 max-w-md sm:max-w-xl mx-auto drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)]">

          </p>
        </motion.div>

        {/* Call to action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.46, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4 w-full max-w-[280px] sm:max-w-none mx-auto"
        >
          <Button
            onClick={() => {
              openBookingModal();
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("open-booking-modal"));
              }
            }}
            className="bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] border border-[#E6D4B7] hover:border-[#F8F5EE] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer w-full sm:w-auto"
          >
            Book Your Stay
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/rooms")}
            className="bg-[#263E32]/55 hover:bg-[#263E32]/90 text-[#F8F5EE] hover:text-[#F8F5EE] border border-[#E6D4B7]/80 hover:border-[#E6D4B7] rounded-[4px] px-8 h-12 sm:h-auto sm:py-3.5 text-xs sm:text-[13px] font-button font-medium uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer w-full sm:w-auto"
          >
            Explore Our Rooms
          </Button>
        </motion.div>
      </div>

      {/* Minimal Animated Scroll Arrow */}
      <motion.button
        type="button"
        aria-label="Scroll down"
        style={{ opacity }}
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 z-10 p-2 text-[#E6D4B7]/90 hover:text-[#F8F5EE] transition-colors cursor-pointer"
        onClick={() => {
          window.scrollTo({ top: window.innerHeight * 0.85, behavior: "smooth" });
        }}
      >
        <ArrowDown className="w-5 h-5" strokeWidth={1.25} aria-hidden="true" />
      </motion.button>
    </section>
  );
}

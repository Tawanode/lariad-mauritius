"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useBookingModal } from "@/components/global/BookingContext";
import { useRouter } from "next/navigation";
import { Phone } from "lucide-react";

export default function FinalCTA() {
  const router = useRouter();
  const { openBookingModal } = useBookingModal();

  return (
    <section className="relative py-32 overflow-hidden border-b border-white/10">
      <div 
        className="absolute inset-0 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: "url('/images/ella_sun_star_exterior.jpg')" }}
      />
      <div className="absolute inset-0 bg-palm-green/85 mix-blend-multiply" />
      
      <div className="container relative z-10 mx-auto px-4 md:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8 }}
          className="max-w-3xl mx-auto space-y-8"
        >
          <span className="font-sans text-warm-sand uppercase tracking-widest text-xs sm:text-sm font-semibold block">
            Ella Sun Star Guest House
          </span>
          <h2 className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl text-white leading-tight">
            Planning Your Stay in Ella?
          </h2>
          <p className="hidden md:block font-sans text-base sm:text-lg md:text-xl text-white/90 font-light max-w-2xl mx-auto leading-relaxed">
            Planning a visit to Ella? Contact Ella Sun Star Guest House to enquire about room options, travel dates, breakfast arrangements, and your upcoming stay. Our peaceful hillside setting offers a relaxing place to unwind while discovering the beauty of Sri Lanka.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Button 
              onClick={openBookingModal}
              className="bg-coral-accent hover:bg-coral-accent/90 text-white rounded-full px-10 py-6 text-lg font-button shadow-lg w-full sm:w-auto cursor-pointer"
            >
              Check Availability
            </Button>
            <Button 
              variant="outline" 
              onClick={() => router.push('/rooms')}
              className="bg-white/10 hover:bg-white/20 text-white border-white/30 rounded-full px-10 py-6 text-lg font-button backdrop-blur-sm w-full sm:w-auto cursor-pointer"
            >
              Explore Our Rooms
            </Button>
          </div>
          
          <div className="pt-2 text-white/90 font-sans text-sm font-medium flex items-center justify-center gap-2">
            <Phone className="w-4 h-4 text-warm-sand" />
            <span>Direct Call & WhatsApp:</span>
            <a
              href="tel:+94774260499"
              className="text-warm-sand hover:underline font-semibold"
            >
              +94 77 426 0499
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

"use client";

import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { useState } from "react";
import { Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBookingModal } from "@/components/global/BookingContext";
import { propertyDetails } from "@/data/content";

export default function FloatingCTA() {
  const { scrollY } = useScroll();
  const [isVisible, setIsVisible] = useState(false);
  const { openBookingModal } = useBookingModal();

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (latest > 300) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  });

  return (
    <>
      <motion.div
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 md:hidden flex items-center gap-3 w-[calc(100vw-2rem)] max-w-sm"
        initial={{ opacity: 0, y: 20 }}
        animate={{ 
          opacity: isVisible ? 1 : 0, 
          y: isVisible ? 0 : 20,
          pointerEvents: isVisible ? "auto" : "none"
        }}
        transition={{ duration: 0.3 }}
      >
        <Button 
          onClick={openBookingModal}
          className="flex-1 bg-coral-accent hover:bg-coral-accent/90 text-white shadow-xl rounded-full py-6 text-base font-button cursor-pointer"
        >
          Check Availability
        </Button>
        <a
          href={`tel:${propertyDetails.phoneRaw}`}
          className="w-12 h-12 bg-palm-green text-white rounded-full flex items-center justify-center shadow-xl hover:bg-palm-green/90 transition-colors shrink-0"
          title={`Call ${propertyDetails.phone}`}
          aria-label={`Call ${propertyDetails.phone}`}
        >
          <Phone className="w-5 h-5" />
        </a>
      </motion.div>
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { propertyDetails } from "@/data/content";

export default function FloatingCTA({
  bookingHref = "/booking",
  bookingLabel = "Book Your Stay",
  phone,
}: {
  bookingHref?: string;
  bookingLabel?: string;
  phone?: string;
} = {}) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    let rafId = 0;
    const update = () => {
      rafId = 0;
      setIsVisible(window.scrollY > 300);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const displayPhone = phone ?? propertyDetails.phone;
  const telHref = `tel:${displayPhone.replace(/[^\d+]/g, "")}`;

  return (
    <div
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 md:hidden flex items-center gap-3 w-[calc(100vw-2rem)] max-w-sm transition-[opacity,transform] duration-300 motion-reduce:transition-none ${
        isVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-5 pointer-events-none"
      }`}
    >
      <Link
        href={bookingHref}
        className="flex-1 inline-flex items-center justify-center bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] shadow-xl rounded-full py-3.5 px-6 text-sm font-button font-semibold uppercase tracking-[0.12em] transition-colors"
      >
        {bookingLabel}
      </Link>
      <a
        href={telHref}
        className="w-12 h-12 bg-palm-green text-white rounded-full flex items-center justify-center shadow-xl hover:bg-palm-green/90 transition-colors shrink-0"
        title={`Call ${displayPhone}`}
        aria-label={`Call ${displayPhone}`}
      >
        <Phone className="w-5 h-5" />
      </a>
    </div>
  );
}

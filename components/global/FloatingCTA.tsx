"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { propertyDetails } from "@/data/content";
import { useLenis } from "@/components/global/LenisProvider";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/translations";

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
  const lenis = useLenis();
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const dict = getDictionary(locale);
  const localizedBookingHref = localizeHref(bookingHref, locale);
  const localizedBookingLabel =
    locale === "fr" ? dict.floatingCta.bookNow : bookingLabel;

  useEffect(() => {
    let rafId = 0;
    let initFrame = 0;

    const onScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          setIsVisible(Math.max(window.scrollY, 0) > 300);
        });
      }
    };

    // Sync initial visibility on the next frame (setState is deferred out of
    // the effect body to avoid cascading renders).
    initFrame = requestAnimationFrame(() => {
      setIsVisible(Math.max(window.scrollY, 0) > 300);
    });

    if (lenis) {
      lenis.on("scroll", onScroll);
      return () => {
        cancelAnimationFrame(initFrame);
        if (rafId) window.cancelAnimationFrame(rafId);
        lenis.off("scroll", onScroll);
      };
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(initFrame);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [lenis]);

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
        href={localizedBookingHref}
        className="flex-1 inline-flex items-center justify-center bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] shadow-xl rounded-full py-3.5 px-6 text-sm font-button font-semibold uppercase tracking-[0.12em] transition-colors"
      >
        {localizedBookingLabel}
      </Link>
      <a
        href={telHref}
        className="w-12 h-12 bg-palm-green text-white rounded-full flex items-center justify-center shadow-xl hover:bg-palm-green/90 transition-colors shrink-0"
        title={`${dict.floatingCta.callUs} ${displayPhone}`}
        aria-label={`${dict.floatingCta.callUs} ${displayPhone}`}
      >
        <Phone className="w-5 h-5" />
      </a>
    </div>
  );
}

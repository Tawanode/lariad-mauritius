"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Sun,
  Home,
  Bed,
  Compass,
  Image as ImageIcon,
  Info,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useBookingModal } from "@/components/global/BookingContext";

const NAV_LINKS = [
  { name: "Home", href: "/", icon: Home },
  { name: "Rooms & Suites", href: "/rooms", icon: Bed },
  { name: "Experiences", href: "/experiences", icon: Compass },
  { name: "Gallery", href: "/gallery", icon: ImageIcon },
  { name: "About Us", href: "/about", icon: Info },
  { name: "Contact", href: "/contact", icon: Phone },
];

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const { openBookingModal } = useBookingModal();
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent background scrolling while mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  // Handle Escape key to close mobile menu and restore focus
  useEffect(() => {
    if (!isMobileMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMobileMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileMenuOpen]);

  // Close mobile menu on resize to desktop (>= 768px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768 && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isMobileMenuOpen]);

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
    toggleButtonRef.current?.focus();
  };

  const isDarkHeroPage = pathname === "/" || pathname === "/rooms";
  const useDarkText = isScrolled || !isDarkHeroPage || isMobileMenuOpen;

  return (
    <>
      <header
        className={cn(
          "fixed top-0 left-0 right-0 z-[100] transition-all duration-300",
          isScrolled || isMobileMenuOpen
            ? "bg-off-white/95 md:bg-off-white/85 backdrop-blur-md border-b border-warm-sand/30 py-2.5 md:py-3 shadow-xs"
            : "bg-transparent py-3.5 md:py-5"
        )}
      >
        <div className="container mx-auto px-4 md:px-8 flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            onClick={() => {
              if (isMobileMenuOpen) {
                closeMobileMenu();
              }
            }}
            className="flex items-center gap-2 group z-[110]"
          >
            <Sun
              className={cn(
                "w-6 h-6 md:w-7 md:h-7 transition-transform group-hover:rotate-45",
                useDarkText ? "text-palm-green" : "text-warm-sand"
              )}
            />
            <span
              className={cn(
                "font-display text-lg sm:text-xl md:text-2xl font-semibold tracking-wide",
                useDarkText ? "text-deep-charcoal" : "text-white"
              )}
            >
              Ella Sun Star{" "}
              <span className={cn(useDarkText ? "text-palm-green" : "text-warm-sand")}>
                Guest House
              </span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-7">
            <ul className="flex items-center gap-5 lg:gap-6">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="relative font-sans text-sm font-medium transition-colors hover:text-palm-green"
                    >
                      <span
                        className={cn(
                          isActive && useDarkText ? "text-palm-green font-semibold" : "",
                          !isActive && useDarkText ? "text-deep-charcoal" : "",
                          !useDarkText ? "text-white hover:text-warm-sand" : ""
                        )}
                      >
                        {link.name}
                      </span>
                      {isActive && (
                        <motion.div
                          layoutId="nav-underline"
                          className="absolute left-0 right-0 -bottom-1 h-0.5 bg-palm-green rounded-full"
                          transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                openBookingModal();
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("open-booking-modal"));
                }
              }}
              className="bg-coral-accent hover:bg-coral-accent/90 text-white font-button rounded-full px-6 py-2.5 text-sm font-semibold transition-all duration-200 shadow-sm hover:shadow cursor-pointer active:scale-95 inline-flex items-center justify-center"
            >
              Check Availability
            </button>
          </nav>

          {/* Mobile Toggle Button */}
          <button
            ref={toggleButtonRef}
            type="button"
            className={cn(
              "md:hidden z-[110] w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full transition-colors cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm-green",
              useDarkText
                ? "text-deep-charcoal hover:bg-warm-sand/25 active:bg-warm-sand/40"
                : "text-white hover:bg-white/10 active:bg-white/20"
            )}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation-menu"
          >
            {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </header>

      {/* Refined Mobile Nav Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-navigation-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="fixed inset-0 z-[90] bg-off-white flex flex-col pt-[60px] md:hidden overflow-hidden"
          >
            <div className="flex flex-col flex-1 w-full max-w-md mx-auto px-4 sm:px-6 py-4 overflow-y-auto overscroll-contain justify-between overflow-x-hidden">
              {/* Navigation Links */}
              <nav aria-label="Mobile Navigation" className="w-full">
                <ul className="flex flex-col gap-1 w-full">
                  {NAV_LINKS.map((link) => {
                    const isActive = pathname === link.href;
                    const Icon = link.icon;
                    return (
                      <li key={link.href} className="w-full">
                        <Link
                          href={link.href}
                          onClick={closeMobileMenu}
                          className={cn(
                            "group flex items-center gap-3.5 px-4 py-3 rounded-xl transition-all duration-150 min-h-[48px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-palm-green",
                            isActive
                              ? "bg-palm-green/10 text-palm-green font-semibold"
                              : "text-deep-charcoal hover:bg-warm-sand/20 active:bg-warm-sand/30"
                          )}
                        >
                          <Icon
                            className={cn(
                              "w-5 h-5 shrink-0 transition-colors",
                              isActive
                                ? "text-palm-green"
                                : "text-deep-charcoal/50 group-hover:text-palm-green"
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              "font-display text-lg tracking-wide transition-colors",
                              isActive ? "text-palm-green" : "text-deep-charcoal group-hover:text-palm-green"
                            )}
                          >
                            {link.name}
                          </span>
                          {isActive && (
                            <span
                              className="ml-auto w-1.5 h-1.5 rounded-full bg-palm-green"
                              aria-hidden="true"
                            />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              {/* Booking CTA Button */}
              <div className="pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] w-full flex flex-col gap-3 mt-auto shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    closeMobileMenu();
                    openBookingModal();
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("open-booking-modal"));
                    }
                  }}
                  className="w-full bg-coral-accent hover:bg-coral-accent/90 active:bg-coral-accent/95 text-white font-button rounded-full py-3.5 px-6 text-base font-semibold shadow-md transition-all cursor-pointer active:scale-[0.98] inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral-accent"
                >
                  Check Availability
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

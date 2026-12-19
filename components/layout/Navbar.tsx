"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Palmtree,
  Home,
  Bed,
  Compass,
  Image as ImageIcon,
  Info,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useBookingModal } from "@/components/global/BookingContext";

export type NavbarVariant = "dark" | "light";

const LIGHT_HEADER_ROUTES = ["/experiences", "/gallery", "/about", "/contact"];

const NAV_LINKS = [
  { name: "Home", href: "/", icon: Home },
  { name: "Rooms", href: "/rooms", icon: Bed },
  { name: "Island Experiences", href: "/experiences", icon: Compass },
  { name: "Gallery", href: "/gallery", icon: ImageIcon },
  { name: "About", href: "/about", icon: Info },
  { name: "Contact", href: "/contact", icon: Phone },
];

export default function Navbar({
  variant: variantOverride,
}: {
  variant?: NavbarVariant;
} = {}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const resolvedVariant: NavbarVariant =
    variantOverride ??
    (LIGHT_HEADER_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    )
      ? "light"
      : "dark");
  const isLight = resolvedVariant === "light";
  const { openBookingModal } = useBookingModal();
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    lastScrollYRef.current = Math.max(window.scrollY, 0);

    const handleScroll = () => {
      const currentY = Math.max(window.scrollY, 0);
      const pastHero = isHome ? currentY > window.innerHeight * 0.75 : currentY > 80;

      setIsScrolled(isHome ? currentY > window.innerHeight * 0.75 : currentY > 24);

      if (!pastHero || isMobileMenuOpen) {
        setIsHidden(false);
        lastScrollYRef.current = currentY;
      } else if (Math.abs(currentY - lastScrollYRef.current) > 6) {
        if (currentY > lastScrollYRef.current) {
          setIsHidden(true);
        } else {
          setIsHidden(false);
        }
        lastScrollYRef.current = currentY;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isHome, isMobileMenuOpen]);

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

  const shouldHide = isHidden && !isMobileMenuOpen;

  return (
    <motion.header
      role="banner"
      initial={false}
      animate={{
        y: shouldHide ? "-100%" : "0%",
        opacity: shouldHide ? 0 : 1,
      }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "fixed top-0 left-0 right-0 z-50 will-change-transform transition-[padding] duration-500",
        isScrolled ? "py-3" : "py-3.5 md:py-4",
        shouldHide && "pointer-events-none"
      )}
    >
      {/* Top gradient layer fading smoothly into the page */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 transition-opacity duration-500",
          isLight ? "h-24 sm:h-28" : "h-28 sm:h-32",
          isScrolled || isMobileMenuOpen ? "opacity-0" : "opacity-100"
        )}
        style={{
          background: isLight
            ? "linear-gradient(to bottom, rgba(248, 245, 238, 0.98) 0%, rgba(248, 245, 238, 0.92) 55%, rgba(248, 245, 238, 0) 100%)"
            : "linear-gradient(to bottom, rgba(20, 35, 28, 0.88) 0%, rgba(20, 35, 28, 0.72) 42%, rgba(20, 35, 28, 0.34) 72%, rgba(20, 35, 28, 0) 100%)",
        }}
      />

      {/* Solid background layer when scrolled or mobile menu open */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-500",
          isLight
            ? "bg-[#F8F5EE] border-b border-[#E6D4B7]/70"
            : "bg-[#14231C] border-b border-[#E6D4B7]/15",
          isScrolled || isMobileMenuOpen ? "opacity-100" : "opacity-0"
        )}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
        {/* Left: Brand / Logo */}
        <Link
          href="/"
          className={cn(
            "justify-self-start flex items-center gap-2.5 group transition-transform focus-visible:outline-none focus-visible:ring-2 rounded",
            isLight
              ? "focus-visible:ring-[#263E32]/70"
              : "focus-visible:ring-[#E6D4B7]/70"
          )}
          aria-label="L&apos;Escale Vanille - 500m de l&apos;aéroport - Back to Homepage"
        >
          <Palmtree
            className={cn(
              "w-5 h-5 sm:w-6 sm:h-6 transition-colors duration-300",
              isLight ? "text-[#263E32]" : "text-[#E6D4B7]"
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "font-display text-xl sm:text-2xl font-medium tracking-[0.03em] whitespace-nowrap transition-colors duration-300",
              isLight ? "text-[#263E32]" : "text-[#F8F5EE]"
            )}
          >
            L&apos;Escale Vanille
          </span>
        </Link>

        {/* Center: Desktop Navigation Links */}
        <nav
          aria-label="Main Navigation"
          className="hidden md:flex items-center justify-self-center gap-5 lg:gap-8"
        >
          {NAV_LINKS.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.name}
                href={link.href}
                className={cn(
                  "group relative py-1 font-button text-[13px] font-medium tracking-[0.04em] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 rounded",
                  isLight
                    ? "text-[#263E32] focus-visible:ring-[#263E32]/70"
                    : "text-[#F8F5EE] focus-visible:ring-[#E6D4B7]/70"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                {link.name}
                {isActive ? (
                  <motion.span
                    layoutId="activeNavIndicator"
                    className={cn(
                      "absolute bottom-0 left-0 right-0 h-[1.5px]",
                      isLight ? "bg-[#263E32]" : "bg-[#E6D4B7]"
                    )}
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    aria-hidden="true"
                  />
                ) : (
                  <span
                    className={cn(
                      "absolute bottom-0 left-0 right-0 h-[1px] origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100",
                      isLight ? "bg-[#263E32]/75" : "bg-[#E6D4B7]/85"
                    )}
                    aria-hidden="true"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Desktop CTA Button */}
        <div className="hidden md:flex items-center justify-self-end">
          <Button
            onClick={() => {
              openBookingModal();
              if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("open-booking-modal"));
              }
            }}
            className={cn(
              "rounded-[3px] px-4 py-2 h-auto text-[11px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 cursor-pointer",
              isLight
                ? "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE]"
                : "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#14231C]"
            )}
          >
            Book Your Stay
          </Button>
        </div>

        {/* Mobile Hamburger / Close Button */}
        <button
          ref={toggleButtonRef}
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className={cn(
            "md:hidden p-2 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer",
            isLight
              ? "text-[#263E32] hover:text-[#1C2F26] focus-visible:ring-[#263E32]/70"
              : "text-[#F8F5EE] hover:text-[#E6D4B7] focus-visible:ring-[#E6D4B7]/70"
          )}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-navigation-menu"
        >
          {isMobileMenuOpen ? (
            <X className="w-6 h-6" aria-hidden="true" />
          ) : (
            <Menu className="w-6 h-6" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            id="mobile-navigation-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className={cn(
              "relative z-10 md:hidden border-t overflow-hidden",
              isLight
                ? "bg-[#F8F5EE] border-[#E6D4B7]/70"
                : "bg-[#14231C] border-[#E6D4B7]/15"
            )}
          >
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col gap-4">
              <nav aria-label="Mobile Navigation Links" className="flex flex-col gap-1.5">
                {NAV_LINKS.map((link) => {
                  const isActive = pathname === link.href;
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.name}
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3.5 py-2.5 px-3 rounded-lg font-button text-sm font-medium tracking-[0.03em] transition-colors",
                        isLight
                          ? isActive
                            ? "bg-[#263E32]/10 text-[#263E32]"
                            : "text-[#263E32] hover:bg-[#263E32]/6"
                          : isActive
                            ? "bg-[#E6D4B7]/12 text-[#E6D4B7]"
                            : "text-[#F8F5EE] hover:bg-[#F8F5EE]/8 hover:text-[#E6D4B7]"
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon
                        className={cn(
                          "w-4 h-4",
                          isLight
                            ? isActive
                              ? "text-[#263E32]"
                              : "text-[#263E32]/80"
                            : isActive
                              ? "text-[#E6D4B7]"
                              : "text-[#E6D4B7]/80"
                        )}
                        aria-hidden="true"
                      />
                      <span>{link.name}</span>
                    </Link>
                  );
                })}
              </nav>

              <div
                className={cn(
                  "pt-3 border-t flex flex-col gap-3",
                  isLight ? "border-[#E6D4B7]/70" : "border-[#E6D4B7]/15"
                )}
              >
                <Button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openBookingModal();
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("open-booking-modal"));
                    }
                  }}
                  className={cn(
                    "w-full rounded-[3px] py-3 h-auto font-button text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer",
                    isLight
                      ? "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE]"
                      : "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#14231C]"
                  )}
                >
                  Book Your Stay
                </Button>
                <div
                  className={cn(
                    "text-center font-button text-xs pt-0.5",
                    isLight ? "text-[#62685F]" : "text-[#E6D4B7]/75"
                  )}
                >
                  2 Aroa Aline, 98702 Faa&apos;a, Tahiti, French Polynesia
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

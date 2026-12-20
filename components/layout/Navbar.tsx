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
  Building2,
  Bed,
  Compass,
  Image as ImageIcon,
  Info,
  Phone,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type NavbarVariant = "dark" | "light";

export interface NavbarLinkItem {
  label: string;
  href: string;
}

const LIGHT_HEADER_ROUTES = ["/experiences", "/gallery", "/about", "/contact", "/booking"];

const DEFAULT_NAV_LINKS: NavbarLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Our Properties", href: "/properties" },
  { label: "Rooms", href: "/rooms" },
  { label: "Island Experiences", href: "/experiences" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function getNavIcon(href: string): LucideIcon {
  if (href === "/") return Home;
  if (href.startsWith("/properties")) return Building2;
  if (href.startsWith("/rooms")) return Bed;
  if (href.startsWith("/experiences")) return Compass;
  if (href.startsWith("/gallery")) return ImageIcon;
  if (href.startsWith("/about")) return Info;
  if (href.startsWith("/contact")) return Phone;
  return Compass;
}

function resolveNavbarVariant(pathname: string): NavbarVariant {
  if (
    LIGHT_HEADER_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    )
  ) {
    return "light";
  }

  // `/properties` directory and `/properties/[slug]/rooms/[roomSlug]` use light ivory intros
  if (pathname === "/properties") {
    return "light";
  }
  if (/^\/properties\/[^/]+\/rooms\/[^/]+\/?$/.test(pathname)) {
    return "light";
  }

  // `/`, `/rooms`, `/properties/[slug]`, and `/properties/[slug]/rooms` use full-bleed dark heroes
  return "dark";
}

function isLinkActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/properties") {
    return pathname === "/properties" || pathname.startsWith("/properties/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navbar({
  variant: variantOverride,
  navLinks,
  propertyAddress = "2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia",
  brandName = "L'Escale Vanille",
  bookingHref = "/booking",
  bookingLabel = "Book Your Stay",
}: {
  variant?: NavbarVariant;
  navLinks?: NavbarLinkItem[];
  propertyAddress?: string;
  brandName?: string;
  bookingHref?: string;
  bookingLabel?: string;
} = {}) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const isHome = pathname === "/";
  const resolvedVariant: NavbarVariant =
    variantOverride ?? resolveNavbarVariant(pathname);
  const isLight = resolvedVariant === "light";
  const resolvedLinks =
    navLinks && navLinks.length > 0 ? navLinks : DEFAULT_NAV_LINKS;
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

  // Close mobile menu on resize to desktop (>= 1024px)
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024 && isMobileMenuOpen) {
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

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-8 xl:px-10 flex items-center justify-between lg:grid lg:grid-cols-[auto_1fr_auto] lg:gap-4 xl:gap-8 lg:items-center">
        {/* Left: Brand / Logo */}
        <Link
          href="/"
          className={cn(
            "justify-self-start flex items-center gap-2.5 group transition-transform shrink-0 focus-visible:outline-none focus-visible:ring-2 rounded",
            isLight
              ? "focus-visible:ring-[#263E32]/70"
              : "focus-visible:ring-[#E6D4B7]/70"
          )}
          aria-label={`${brandName} - Back to Homepage`}
        >
          <Palmtree
            className={cn(
              "w-5 h-5 sm:w-6 sm:h-6 shrink-0 transition-colors duration-300",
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
            {brandName}
          </span>
        </Link>

        {/* Center: Desktop Navigation Links */}
        <nav
          aria-label="Main Navigation"
          className="hidden lg:flex items-center justify-self-center gap-4 xl:gap-7"
        >
          {resolvedLinks.map((link) => {
            const isActive = isLinkActive(pathname, link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "group relative py-1 font-button text-[13px] font-medium tracking-[0.03em] xl:tracking-[0.04em] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 rounded",
                  isLight
                    ? "text-[#263E32] focus-visible:ring-[#263E32]/70"
                    : "text-[#F8F5EE] focus-visible:ring-[#E6D4B7]/70"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                {link.label}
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
        <div className="hidden lg:flex items-center justify-self-end shrink-0">
          <Link
            href={bookingHref}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-[3px] px-4 py-2 text-[11px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2",
              isLight
                ? "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32]/70"
                : "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#14231C] focus-visible:ring-[#E6D4B7]/70"
            )}
          >
            {bookingLabel}
          </Link>
        </div>

        {/* Mobile / Tablet Hamburger / Close Button */}
        <button
          ref={toggleButtonRef}
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className={cn(
            "lg:hidden p-2 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 cursor-pointer",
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

      {/* Mobile / Tablet Menu Dropdown */}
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
              "relative z-10 lg:hidden border-t overflow-hidden",
              isLight
                ? "bg-[#F8F5EE] border-[#E6D4B7]/70"
                : "bg-[#14231C] border-[#E6D4B7]/15"
            )}
          >
            <div className="max-w-7xl mx-auto px-5 sm:px-8 py-5 flex flex-col gap-4">
              <nav aria-label="Mobile Navigation Links" className="flex flex-col gap-1.5">
                {resolvedLinks.map((link) => {
                  const isActive = isLinkActive(pathname, link.href);
                  const Icon = getNavIcon(link.href);
                  return (
                    <Link
                      key={link.href}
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
                      <span>{link.label}</span>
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
                <Link
                  href={bookingHref}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={cn(
                    "w-full inline-flex items-center justify-center rounded-[3px] py-3 font-button text-xs uppercase tracking-[0.14em] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2",
                    isLight
                      ? "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32]/70"
                      : "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#14231C] focus-visible:ring-[#E6D4B7]/70"
                  )}
                >
                  {bookingLabel}
                </Link>
                <div
                  className={cn(
                    "text-center font-button text-xs pt-0.5",
                    isLight ? "text-[#62685F]" : "text-[#E6D4B7]/75"
                  )}
                >
                  {propertyAddress}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

"use client";

import type Lenis from "lenis";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLenis } from "@/components/global/LenisProvider";
import { LanguageSwitcher } from "@/components/global/LanguageSwitcher";
import {
  getLocaleFromPathname,
  localizeHref,
  stripLocalePrefix,
} from "@/lib/i18n/config";
import { getDictionary, translateText } from "@/lib/i18n/translations";
import {
  Menu,
  X,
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
import { VanillaOrchidLogo } from "@/components/global/VanillaOrchidLogo";

export type NavbarVariant = "dark" | "light";

export interface NavbarLinkItem {
  label: string;
  href: string;
}

const LIGHT_HEADER_ROUTES = [
  "/experiences",
  "/gallery",
  "/about",
  "/contact",
  "/booking",
];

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
  const baseHref = stripLocalePrefix(href);
  if (baseHref === "/") return Home;
  if (baseHref.startsWith("/properties")) return Building2;
  if (baseHref.startsWith("/rooms")) return Bed;
  if (baseHref.startsWith("/experiences")) return Compass;
  if (baseHref.startsWith("/gallery")) return ImageIcon;
  if (baseHref.startsWith("/about")) return Info;
  if (baseHref.startsWith("/contact")) return Phone;
  return Compass;
}

function resolveNavbarVariant(pathname: string): NavbarVariant {
  const basePath = stripLocalePrefix(pathname);
  if (
    LIGHT_HEADER_ROUTES.some(
      (route) => basePath === route || basePath.startsWith(`${route}/`)
    )
  ) {
    return "light";
  }

  // `/properties` directory and `/properties/[slug]/rooms/[roomSlug]` use light ivory intros
  if (basePath === "/properties") {
    return "light";
  }
  if (/^\/properties\/[^/]+\/rooms\/[^/]+\/?$/.test(basePath)) {
    return "light";
  }

  // `/`, `/rooms`, `/properties/[slug]`, and `/properties/[slug]/rooms` use full-bleed dark heroes
  return "dark";
}

function isLinkActive(pathname: string, href: string): boolean {
  const basePath = stripLocalePrefix(pathname);
  const baseHref = stripLocalePrefix(href);
  if (baseHref === "/") return basePath === "/";
  if (baseHref === "/properties") {
    return basePath === "/properties" || basePath.startsWith("/properties/");
  }
  return basePath === baseHref || basePath.startsWith(`${baseHref}/`);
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [pendingNav, setPendingNav] = useState<{
    target: string;
    fromPathname: string;
  } | null>(null);
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const dict = getDictionary(locale);
  const lenis = useLenis();
  const isHome = stripLocalePrefix(pathname) === "/";
  const resolvedVariant: NavbarVariant =
    variantOverride ?? resolveNavbarVariant(pathname);
  const isLight = resolvedVariant === "light";
  const resolvedLinks = (
    navLinks && navLinks.length > 0 ? navLinks : DEFAULT_NAV_LINKS
  ).map((link) => ({
    label: translateText(link.label, locale),
    href: localizeHref(link.href, locale),
  }));
  const localizedHomeHref = localizeHref("/", locale);
  const localizedBookingHref = localizeHref(bookingHref, locale);
  const localizedBookingLabel =
    locale === "fr" ? dict.nav.bookYourStay : bookingLabel;
  const compactBookingLabel = locale === "fr" ? "Réserver" : "Book";
  const menuLabel = locale === "fr" ? "Menu" : "Menu";
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuLinksRef = useRef<Array<HTMLAnchorElement | null>>([]);
  const lastScrollYRef = useRef(0);
  const menuOpenRef = useRef(false);

  useEffect(() => {
    menuOpenRef.current = isMenuOpen;
  }, [isMenuOpen]);

  // Scroll-driven header state (scrolled / hide-on-scroll) is driven by the
  // single Lenis animation frame so there is no redundant window scroll listener
  // or duplicate RAF loop alongside Lenis. State only changes when the derived
  // boolean actually flips, so React bails out during steady scrolling.
  useEffect(() => {
    lastScrollYRef.current = Math.max(window.scrollY, 0);
    let rafId = 0;
    let initFrame = 0;

    const update = (y: number) => {
      rafId = 0;
      const currentY = Math.max(y, 0);
      const pastHero = isHome ? currentY > window.innerHeight * 0.75 : currentY > 80;

      setIsScrolled(isHome ? currentY > window.innerHeight * 0.75 : currentY > 24);

      if (!pastHero || menuOpenRef.current) {
        setIsHidden(false);
        lastScrollYRef.current = currentY;
      } else if (Math.abs(currentY - lastScrollYRef.current) > 6) {
        setIsHidden(currentY > lastScrollYRef.current);
        lastScrollYRef.current = currentY;
      }
    };

    const onLenisScroll = (lenisInstance: Lenis) => {
      if (!rafId) rafId = requestAnimationFrame(() => update(lenisInstance.scroll));
    };

    if (lenis) {
      initFrame = requestAnimationFrame(() => update(window.scrollY));
      lenis.on("scroll", onLenisScroll);
      return () => {
        cancelAnimationFrame(initFrame);
        lenis.off("scroll", onLenisScroll);
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    // Fallback when Lenis is not available (e.g. used outside the provider).
    const handleScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(() => update(window.scrollY));
    };

    initFrame = requestAnimationFrame(() => update(window.scrollY));
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(initFrame);
      window.removeEventListener("scroll", handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isHome, lenis]);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [isMenuOpen]);

  // Handle Escape and arrow key navigation inside dropdown
  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsMenuOpen(false);
        toggleButtonRef.current?.focus();
        return;
      }

      const items = menuLinksRef.current.filter(
        (el): el is HTMLAnchorElement => el !== null
      );
      if (items.length === 0) return;

      const currentIndex = items.indexOf(
        document.activeElement as HTMLAnchorElement
      );

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        items[nextIndex]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        items[prevIndex]?.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMenuOpen]);

  const pendingHref =
    pendingNav &&
      pendingNav.fromPathname === pathname &&
      pendingNav.target !== pathname
      ? pendingNav.target
      : null;
  const isNavigating = pendingHref !== null;
  const shouldHide = isHidden && !isMenuOpen;

  const handleNavClick = (href: string) => {
    setIsMenuOpen(false);
    if (
      href.startsWith("/") &&
      !href.startsWith("//") &&
      href.split("#")[0] !== pathname
    ) {
      setPendingNav({ target: href.split("#")[0] || "/", fromPathname: pathname });
    }
  };

  return (
    <header
      role="banner"
      className={cn(
        "fixed top-0 left-0 right-0 z-50 will-change-transform transition-[transform,opacity,padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        isScrolled ? "py-3" : "py-3.5 md:py-4",
        shouldHide
          ? "-translate-y-full opacity-0 pointer-events-none"
          : "translate-y-0 opacity-100"
      )}
    >
      {/* Subtle optimistic top progress indicator during route transitions */}
      {isNavigating && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-0 inset-x-0 z-50 h-[2px] overflow-hidden bg-[#E6D4B7]/40"
        >
          <div
            className={cn(
              "h-full w-1/3 animate-pulse",
              isLight ? "bg-[#263E32]" : "bg-[#E6D4B7]"
            )}
          />
        </div>
      )}

      {/* Top gradient layer fading smoothly into the page */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 transition-opacity duration-500",
          isLight ? "h-24 sm:h-28" : "h-[88px] sm:h-[108px]",
          isScrolled ? "opacity-0" : "opacity-100"
        )}
        style={{
          background: isLight
            ? "linear-gradient(to bottom, rgba(248, 245, 238, 0.98) 0%, rgba(248, 245, 238, 0.92) 55%, rgba(248, 245, 238, 0) 100%)"
            : "linear-gradient(to bottom, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0.22) 50%, rgba(0, 0, 0, 0) 100%)",
        }}
      />

      {/* Solid background layer when scrolled */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 transition-opacity duration-500",
          isLight
            ? "bg-[#F8F5EE] border-b border-[#E6D4B7]/70"
            : "bg-[#14231C] border-b border-[#E6D4B7]/15",
          isScrolled ? "opacity-100" : "opacity-0"
        )}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 xl:px-10 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
        {/* Left: Refined Menu Trigger + Anchored Dropdown Panel */}
        <div
          ref={menuContainerRef}
          className="relative justify-self-start flex items-center"
        >
          <button
            ref={toggleButtonRef}
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            className={cn(
              "inline-flex items-center gap-2.5 py-1.5 pr-2 -ml-1 pl-1 rounded-[3px] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 cursor-pointer whitespace-nowrap",
              isLight
                ? "text-[#263E32] hover:text-[#1C2F26] focus-visible:ring-[#263E32]/70"
                : "text-[#F8F5EE] hover:text-[#E6D4B7] focus-visible:ring-[#E6D4B7]/70"
            )}
            aria-label={isMenuOpen ? dict.nav.closeMenu : dict.nav.openMenu}
            aria-expanded={isMenuOpen}
            aria-controls="site-navigation-dropdown"
            aria-haspopup="true"
          >
            <span className="relative flex h-5 w-5 items-center justify-center shrink-0">
              <Menu
                className={cn(
                  "h-5 w-5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  isMenuOpen
                    ? "opacity-0 rotate-45 scale-75"
                    : "opacity-100 rotate-0 scale-100"
                )}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <X
                className={cn(
                  "absolute h-5 w-5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  isMenuOpen
                    ? "opacity-100 rotate-0 scale-100"
                    : "opacity-0 -rotate-45 scale-75"
                )}
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </span>
            <span className="hidden sm:inline font-button text-[11px] font-semibold uppercase tracking-[0.18em]">
              {menuLabel}
            </span>
          </button>

          {/* Boutique Forest-Green Dropdown Panel */}
          <div
            id="site-navigation-dropdown"
            role="region"
            aria-label={dict.nav.mainAria}
            aria-hidden={!isMenuOpen}
            className={cn(
              "absolute left-0 top-full mt-3.5 w-[min(calc(100vw-2rem),310px)] sm:w-[320px] rounded-[6px] border border-[#E6D4B7]/20 bg-[#14231C] text-[#F8F5EE] shadow-[0_24px_60px_-15px_rgba(10,18,14,0.48)] origin-top-left transition-[opacity,transform,visibility] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              isMenuOpen
                ? "opacity-100 translate-y-0 scale-100 visible pointer-events-auto"
                : "opacity-0 -translate-y-2 scale-[0.98] invisible pointer-events-none"
            )}
          >
            <div className="p-3 sm:p-4 flex flex-col gap-3">
              <nav
                aria-label={dict.nav.mainAria}
                className="flex flex-col gap-1"
              >
                {resolvedLinks.map((link, index) => {
                  const isActive = pendingHref
                    ? isLinkActive(pendingHref, link.href)
                    : isLinkActive(pathname, link.href);
                  const Icon = getNavIcon(link.href);
                  return (
                    <Link
                      key={link.href}
                      ref={(el) => {
                        menuLinksRef.current[index] = el;
                      }}
                      href={link.href}
                      tabIndex={isMenuOpen ? 0 : -1}
                      onClick={() => handleNavClick(link.href)}
                      className={cn(
                        "group relative flex items-center gap-3.5 py-2.5 px-3.5 rounded-[4px] font-button text-[13px] font-medium tracking-[0.04em] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7]/70",
                        isActive
                          ? "bg-[#E6D4B7]/12 text-[#E6D4B7]"
                          : "text-[#F8F5EE]/95 hover:bg-[#F8F5EE]/8 hover:text-[#E6D4B7]"
                      )}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-[#E6D4B7] transition-opacity duration-200",
                          isActive
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-50"
                        )}
                      />
                      <Icon
                        className={cn(
                          "w-4 h-4 shrink-0 transition-colors duration-200",
                          isActive
                            ? "text-[#E6D4B7]"
                            : "text-[#E6D4B7]/75 group-hover:text-[#E6D4B7]"
                        )}
                        strokeWidth={1.6}
                        aria-hidden="true"
                      />
                      <span className="truncate">{link.label}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* Mobile-only language toggle inside dropdown to avoid header crowding */}
              <div className="md:hidden pt-3 border-t border-[#E6D4B7]/15 flex items-center justify-between px-2">
                <span className="font-button text-[11px] font-medium uppercase tracking-[0.14em] text-[#E6D4B7]/80">
                  {locale === "fr" ? "Langue" : "Language"}
                </span>
                <Suspense fallback={null}>
                  <LanguageSwitcher
                    isLight={false}
                    compact
                    onSelect={() => setIsMenuOpen(false)}
                  />
                </Suspense>
              </div>

              <div className="pt-2.5 border-t border-[#E6D4B7]/15 px-2 pb-0.5 font-button text-[11px] leading-relaxed text-[#E6D4B7]/70">
                {propertyAddress}
              </div>
            </div>
          </div>
        </div>

        {/* Center: Palm Tree Logo & Brand Name (truly centered via 1fr / auto / 1fr grid) */}
        <Link
          href={localizedHomeHref}
          onClick={() => handleNavClick(localizedHomeHref)}
          className={cn(
            "justify-self-center flex items-center gap-2 sm:gap-2.5 group shrink-0 focus-visible:outline-none focus-visible:ring-2 rounded",
            isLight
              ? "focus-visible:ring-[#263E32]/70"
              : "focus-visible:ring-[#E6D4B7]/70"
          )}
          aria-label={`${brandName} - ${dict.nav.backHome}`}
        >
          <VanillaOrchidLogo
          className={cn(
            "w-5 h-5 sm:w-6 sm:h-6 shrink-0 transition-colors duration-300",
            isLight ? "text-[#263E32]" : "text-[#E6D4B7]"
          )}
          aria-hidden="true"
        />
          <span
            translate="no"
            className={cn(
              "notranslate font-display text-[19px] sm:text-2xl font-medium tracking-[0.03em] whitespace-nowrap transition-colors duration-300",
              isLight ? "text-[#263E32]" : "text-[#F8F5EE]"
            )}
          >
            {brandName}
          </span>
        </Link>

        {/* Right: EN/FR Toggle (md+) & Book Your Stay Button */}
        <div className="justify-self-end flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center">
            <Suspense fallback={null}>
              <LanguageSwitcher isLight={isLight} />
            </Suspense>
          </div>
          <Link
            href={localizedBookingHref}
            onClick={() => handleNavClick(localizedBookingHref)}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap shrink-0 rounded-[3px] px-3 sm:px-4 py-2 text-[11px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2",
              isLight
                ? "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] focus-visible:ring-[#263E32]/70"
                : "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#14231C] focus-visible:ring-[#E6D4B7]/70"
            )}
          >
            <span className="sm:hidden">{compactBookingLabel}</span>
            <span className="hidden sm:inline">{localizedBookingLabel}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}

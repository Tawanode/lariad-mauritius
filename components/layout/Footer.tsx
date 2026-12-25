"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapPin, Phone, MessageCircle, ExternalLink } from "lucide-react";
import { VanillaOrchidLogo } from "@/components/global/VanillaOrchidLogo";
import { propertyDetails } from "@/data/content";
import { getLocaleFromPathname, localizeHref } from "@/lib/i18n/config";
import { getDictionary, translateText } from "@/lib/i18n/translations";
import { CONSENT_OPEN_EVENT } from "@/lib/analytics/ga4";
import { protectBrandNames } from "@/components/global/BrandText";
import type {
  PublicBrandSettings,
  PublicNavigationItem,
  PublicPropertyCard,
} from "@/types/domain";

const DEFAULT_EXPLORE_LINKS: PublicNavigationItem[] = [
  { label: "Home", href: "/" },
  { label: "Our Properties", href: "/properties" },
  { label: "Rooms & Accommodation", href: "/rooms" },
  { label: "Island Experiences", href: "/experiences" },
  { label: "Gallery", href: "/gallery" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const DEFAULT_LEGAL_LINKS: PublicNavigationItem[] = [
  { label: "About", href: "/about" },
  { label: "Accommodation", href: "/rooms" },
  { label: "Experiences", href: "/experiences" },
  { label: "Contact & Policies", href: "/contact" },
];

interface FooterProps {
  exploreLinks?: PublicNavigationItem[];
  legalLinks?: PublicNavigationItem[];
  brand?: PublicBrandSettings;
  primaryProperty?: PublicPropertyCard | null;
  bookingHref?: string;
  bookingLabel?: string;
}

export default function Footer({
  exploreLinks,
  legalLinks,
  brand,
  primaryProperty,
  bookingHref = "/booking",
  bookingLabel = "Book Your Stay",
}: FooterProps = {}) {
  const pathname = usePathname();
  const locale = getLocaleFromPathname(pathname);
  const dict = getDictionary(locale);

  const resolvedExplore = (
    exploreLinks && exploreLinks.length > 0 ? exploreLinks : DEFAULT_EXPLORE_LINKS
  ).map((item) => ({
    label: translateText(item.label, locale),
    href: localizeHref(item.href, locale),
  }));
  const resolvedLegal = (
    legalLinks && legalLinks.length > 0 ? legalLinks : DEFAULT_LEGAL_LINKS
  ).map((item) => ({
    label: translateText(item.label, locale),
    href: localizeHref(item.href, locale),
  }));

  const brandName = brand?.brandName ?? "L'Escale Vanille";
  const siteName = brand?.siteName ?? propertyDetails.name;
  const propertyType = translateText(
    brand?.propertyType ?? propertyDetails.propertyType,
    locale
  );
  const languages = translateText(
    brand?.languagesLabel ?? propertyDetails.languages,
    locale
  );
  const tagline = translateText(
    brand?.tagline ??
    "Self-catering holiday apartments in Fa'a'ā, Tahiti — 500 metres from Tahiti-Faa'a International Airport.",
    locale
  );

  const addressText = primaryProperty
    ? [
      primaryProperty.addressLine,
      [primaryProperty.postalCode, primaryProperty.city]
        .filter(Boolean)
        .join(" "),
      primaryProperty.region,
    ]
      .filter(Boolean)
      .join(", ")
    : propertyDetails.shortAddress;
  const phone = primaryProperty?.phone ?? propertyDetails.phone;
  const phoneRaw = phone.replace(/[^\d+]/g, "");
  const whatsAppUrl = primaryProperty?.whatsAppUrl ?? propertyDetails.whatsAppUrl;
  const directionsUrl =
    primaryProperty?.googleMapsUrl ?? propertyDetails.googleMapsDirectionsUrl;

  const localizedHomeHref = localizeHref("/", locale);
  const localizedBookingHref = localizeHref(bookingHref, locale);
  const localizedContactHref = localizeHref("/contact", locale);
  const localizedBookingLabel =
    locale === "fr" ? dict.cta.bookYourStay : bookingLabel;

  return (
    <footer className="bg-[#263E32] text-[#F8F5EE] py-14 md:py-16">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          {/* Column 1: Property Identity */}
          <div className="space-y-4">
            <Link
              href={localizedHomeHref}
              className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded"
            >
              <VanillaOrchidLogo className="w-6 h-6 text-[#E6D4B7] shrink-0" aria-hidden="true" />
              <span
                translate="no"
                className="notranslate font-display text-2xl font-medium tracking-[0.02em] text-[#F8F5EE]"
              >
                {brandName}
              </span>
            </Link>
            <p className="font-button text-sm text-[#F8F5EE]/80 leading-[1.68] max-w-xs">
              {protectBrandNames(tagline)}
            </p>
            <p className="font-button text-xs text-[#E6D4B7]/90">
              {propertyType}
            </p>
          </div>

          {/* Column 2: Explore */}
          <nav aria-label={dict.footer.footerNavAria}>
            <h3 className="font-display text-xl font-medium text-[#E6D4B7] mb-4">
              {dict.footer.exploreHeading}
            </h3>
            <ul className="space-y-2.5 font-button text-sm text-[#F8F5EE]/85">
              {resolvedExplore.map((item) => (
                <li key={item.href + item.label}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="hover:text-[#E6D4B7] transition-colors inline-block py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Column 3: Location & Contact */}
          <div>
            <h3 className="font-display text-xl font-medium text-[#E6D4B7] mb-4">
              {dict.footer.locationHeading}
            </h3>
            <address className="not-italic space-y-3.5 font-button text-sm text-[#F8F5EE]/85">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#E6D4B7] shrink-0 mt-1" aria-hidden="true" />
                <span className="leading-relaxed">
                  {protectBrandNames(siteName)}
                  <br />
                  {addressText}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#E6D4B7] shrink-0" aria-hidden="true" />
                <a
                  href={`tel:${phoneRaw}`}
                  className="hover:text-[#E6D4B7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  {phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <MessageCircle className="w-4 h-4 text-[#E6D4B7] shrink-0" aria-hidden="true" />
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#E6D4B7] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  WhatsApp: {phone}
                </a>
              </div>
              <div>
                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#E6D4B7] hover:underline inline-flex items-center gap-1.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
                >
                  {dict.footer.directions}
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </div>
            </address>
          </div>

          {/* Column 4: Reservations */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-medium text-[#E6D4B7]">
              {locale === "fr" ? "Réservations" : "Reservations"}
            </h3>
            <p className="font-button text-sm text-[#F8F5EE]/80 leading-[1.68]">
              {locale === "fr"
                ? "Contactez directement vos hôtes Francky et Tevahine pour une arrivée flexible et les disponibilités à Fa'a'ā."
                : "Enquire directly with hosts Francky and Tevahine for flexible check-in and apartment availability in Fa'a'ā."}
            </p>
            <div className="flex flex-col gap-3 pt-1">
              <Link
                href={localizedBookingHref}
                className="w-full inline-flex items-center justify-center bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] rounded-[4px] py-3 px-5 text-xs font-button font-semibold uppercase tracking-[0.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] focus-visible:ring-offset-2 focus-visible:ring-offset-[#263E32]"
              >
                {localizedBookingLabel}
              </Link>
              <Link
                href={localizedContactHref}
                className="text-center font-button text-xs font-medium text-[#E6D4B7] hover:underline py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
              >
                {locale === "fr" ? "Contact & Conditions" : "Contact & Policies"}
              </Link>
            </div>
            <p className="font-button text-xs text-[#F8F5EE]/65">
              {locale === "fr" ? "Langues parlées :" : "Languages spoken:"} {languages}
            </p>
          </div>
        </div>

        {/* Bottom Row */}
        <div className="mt-12 pt-6 border-t border-[#E6D4B7]/15 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-button text-[#F8F5EE]/70">
          <p>
            &copy; {new Date().getFullYear()} {protectBrandNames(siteName)}. {dict.footer.copyrightSuffix}
          </p>
          <div className="flex flex-wrap justify-center gap-6">
            {resolvedLegal.map((item) => (
              <Link
                key={item.href + item.label}
                href={item.href}
                prefetch={false}
                className="hover:text-[#E6D4B7] transition-colors"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}
              className="hover:text-[#E6D4B7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E6D4B7] rounded-xs"
            >
              {locale === "fr" ? "Préférences de cookies" : "Cookie Preferences"}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

import { LenisProvider } from "@/components/global/LenisProvider";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingCTA from "@/components/global/FloatingCTA";
import {
  getPublicLayoutShellProperty,
  getPublishedBrandSettings,
  getPublishedNavigation,
} from "@/lib/repositories";
import { RootTransition } from "@/components/global/RootTransition";
import { LocaleHtmlLangSync } from "@/components/global/LocaleHtmlLangSync";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";

export const revalidate = 3600;

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [navigation, brand, primaryProperty] = await Promise.all([
    getPublishedNavigation(),
    getPublishedBrandSettings(),
    getPublicLayoutShellProperty(),
  ]);

  const fullAddress = primaryProperty
    ? [
        primaryProperty.addressLine,
        [primaryProperty.postalCode, primaryProperty.city]
          .filter(Boolean)
          .join(" "),
        primaryProperty.region,
      ]
        .filter(Boolean)
        .join(", ")
    : "2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia";

  const isBookingEnabled = Boolean(
    primaryProperty &&
      primaryProperty.bookingMode !== "enquiry_only" &&
      (primaryProperty.smoobuBookingUrl || primaryProperty.smoobuEmbedUrl)
  );
  const bookingHref = isBookingEnabled ? "/booking" : "/contact#enquiry-form";
  const bookingLabel = isBookingEnabled
    ? primaryProperty?.bookingCtaLabel?.trim() || "Book Your Stay"
    : "Enquire Now";

  return (
    <>
      <LenisProvider>
        <LocaleHtmlLangSync />
        <GoogleAnalytics />
        <Navbar
          navLinks={navigation.header}
          propertyAddress={fullAddress}
          brandName={brand.brandName}
          bookingHref={bookingHref}
          bookingLabel={bookingLabel}
        />
        <RootTransition>{children}</RootTransition>
        <Footer
          exploreLinks={navigation.footerExplore}
          legalLinks={navigation.footerLegal}
          brand={brand}
          primaryProperty={primaryProperty}
          bookingHref={bookingHref}
          bookingLabel={bookingLabel}
        />
        <FloatingCTA
          bookingHref={bookingHref}
          bookingLabel={bookingLabel}
          phone={primaryProperty?.phone ?? undefined}
        />
      </LenisProvider>
    </>
  );
}
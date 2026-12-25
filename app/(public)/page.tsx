import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Highlights from "@/components/home/Highlights";
import WelcomeStory from "@/components/home/WelcomeStory";
import RoomsPreview from "@/components/home/RoomsPreview";
import SharedSpaces from "@/components/home/SharedSpaces";
import LocalFlavors from "@/components/home/LocalFlavors";
import PropertyGallery from "@/components/home/PropertyGallery";
import GuestReviews from "@/components/home/GuestReviews";
import HomepageFAQ from "@/components/home/HomepageFAQ";
import FinalCTA from "@/components/home/FinalCTA";
import {
  getPrimaryPublishedProperty,
  getPublishedBrandSettings,
  getPublishedPropertyBySlug,
} from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import BookingReviewBanner from "@/components/home/BookingReviewBanner";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildLodgingBusinessJsonLd,
  buildWebPageJsonLd,
  buildWebSiteJsonLd,
} from "@/lib/seo/structured-data";

export const revalidate = 3600;

const FALLBACK_TITLE = "L'Escale Vanille | Accommodation Near Tahiti Airport";
const FALLBACK_DESC =
  "Stay at L'Escale Vanille in Fa'a'ā, Tahiti. Discover self-catering apartments with private bathrooms, just 500 metres from Tahiti-Faa'a Airport.";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("home");
  return buildPageMetadata({
    title: cms?.seo?.title ?? FALLBACK_TITLE,
    description: cms?.seo?.description ?? FALLBACK_DESC,
    canonicalPath: cms?.seo?.canonicalPath ?? "/",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    ogImageAlt:
      cms?.seo?.ogImageAlt ??
      "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function Home() {
  const [cms, primaryProperty, brand] = await Promise.all([
    getPublishedCmsPageBySlug("home"),
    getPrimaryPublishedProperty(),
    getPublishedBrandSettings(),
  ]);
  const fullProperty = primaryProperty
    ? await getPublishedPropertyBySlug(primaryProperty.slug)
    : null;

  const homeStructuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebSiteJsonLd(brand),
      buildWebPageJsonLd({
        type: "WebPage",
        name: cms?.seo?.title ?? FALLBACK_TITLE,
        description: cms?.seo?.description ?? FALLBACK_DESC,
        path: "/",
        locale: "en",
        aboutBusiness: true,
      }),
      buildLodgingBusinessJsonLd(fullProperty ?? primaryProperty, {
        locale: "en",
        nameFallback: brand.siteName,
        description:
          fullProperty?.fullDescription ??
          fullProperty?.shortDescription ??
          FALLBACK_DESC,
        languagesLabel: brand.languagesLabel,
        isPrimary: true,
        includeRooms: true,
      }),
    ],
  };

  if (cms && cms.sections.length > 0) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }}
        />
        <CmsPublicPageRenderer data={{ ...cms, bookingComReview: brand.bookingComReview }} />
      </>
    );
  }

  return (
    <div className="flex flex-col w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }}
      />
      <Hero />
      <BookingReviewBanner locale="en" config={brand.bookingComReview} />
      <Highlights />
      <WelcomeStory />
      <RoomsPreview
        rooms={primaryProperty?.rooms}
        propertySlug={primaryProperty?.slug ?? "lescale-vanille"}
      />
      <SharedSpaces />
      <LocalFlavors />
      <PropertyGallery />
      <GuestReviews />
      <HomepageFAQ />
      <FinalCTA />
    </div>
  );
}

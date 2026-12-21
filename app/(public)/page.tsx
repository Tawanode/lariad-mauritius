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
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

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
  const cms = await getPublishedCmsPageBySlug("home");

  if (cms && cms.sections.length > 0) {
    return <CmsPublicPageRenderer data={cms} />;
  }

  const primaryProperty = await getPrimaryPublishedProperty();

  return (
    <div className="flex flex-col w-full">
      <Hero />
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

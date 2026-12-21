import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getPublishedProperties } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import PropertiesDirectory from "@/components/properties/PropertiesDirectory";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("properties");
  return buildPageMetadata({
    title: cms?.seo?.title ?? "Our Properties in French Polynesia | L'Escale Vanille",
    description:
      cms?.seo?.description ??
      "Browse published self-catering properties and island stays managed by L'Escale Vanille in French Polynesia.",
    canonicalPath: cms?.seo?.canonicalPath ?? "/properties",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    ogImageAlt: cms?.seo?.ogImageAlt ?? "L'Escale Vanille properties in French Polynesia",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function PropertiesPage() {
  const cms = await getPublishedCmsPageBySlug("properties");

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "/" },
      { "@type": "ListItem", position: 2, name: "Our Properties", item: "/properties" },
    ],
  };

  if (cms && cms.sections.length > 0) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
        <CmsPublicPageRenderer data={cms} />
      </>
    );
  }

  const { properties, error } = await getPublishedProperties();

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <section className="pt-24 sm:pt-28 pb-10 md:pb-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
            <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
              <li>
                <Link href="/" className="hover:text-[#263E32] transition-colors">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  Our Properties
                </span>
              </li>
            </ol>
          </nav>
          <div className="max-w-[820px] mx-auto text-center">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              FRENCH POLYNESIA
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              Our Island Properties in French Polynesia
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl mx-auto">
              Discover our published self-catering stays, each offering comfortable independent accommodation and direct local support.
            </p>
          </div>
        </div>
      </section>
      <section className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8 pb-16 md:pb-24">
        {error ? (
          <div role="alert" className="rounded-[6px] border border-[#E6D4B7] bg-white p-8 text-center max-w-xl mx-auto">
            <p className="font-button text-[15px] text-[#62685F]">
              Unable to load published properties right now. Please try again shortly or reach out via{" "}
              <Link href="/contact" className="text-[#263E32] underline">
                Contact &amp; Reservations
              </Link>
              .
            </p>
          </div>
        ) : (
          <PropertiesDirectory properties={properties} />
        )}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { getPrimaryPublishedProperty } from "@/lib/repositories";
import { getPublishedCmsPageBySlug } from "@/lib/cms/public-data";
import { CmsPublicPageRenderer } from "@/components/cms/CmsPublicPageRenderer";
import { buildPageMetadata } from "@/lib/seo/metadata";
import {
  buildBreadcrumbListJsonLd,
  buildLodgingBusinessJsonLd,
  buildWebPageJsonLd,
} from "@/lib/seo/structured-data";
import { translateText } from "@/lib/i18n/translations";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await getPublishedCmsPageBySlug("contact", "fr");
  return buildPageMetadata({
    locale: "fr",
    title: "Contact & Demandes | L'Escale Vanille, Tahiti",
    description:
      "Contactez L'Escale Vanille à Fa'a'ā, Tahiti par téléphone, WhatsApp ou formulaire pour toute question sur votre séjour.",
    canonicalPath: "/fr/contact",
    ogImage: cms?.seo?.ogImageUrl ?? "/images/lescale-vanille-exterior.webp",
    noindex: cms?.seo?.noindex ?? false,
  });
}

export default async function FrenchContactPage() {
  const [cms, primary] = await Promise.all([
    getPublishedCmsPageBySlug("contact", "fr"),
    getPrimaryPublishedProperty(),
  ]);
  if (!cms) return null;

  const frDesc =
    "Contactez L'Escale Vanille à Fa'a'ā, Tahiti par téléphone, WhatsApp ou formulaire pour toute question sur votre séjour.";

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      buildWebPageJsonLd({
        type: "ContactPage",
        name: "Contact & Demandes | L'Escale Vanille, Tahiti",
        description: frDesc,
        path: "/contact",
        locale: "fr",
        includeBreadcrumbRef: true,
        mainEntityBusiness: true,
      }),
      buildBreadcrumbListJsonLd(
        [
          { name: "Accueil", path: "/" },
          { name: "Contact et réservations", path: "/contact" },
        ],
        "fr"
      ),
      buildLodgingBusinessJsonLd(primary, {
        locale: "fr",
        description: frDesc,
        isPrimary: true,
        includeRooms: true,
        roomAmenitiesTranslator: (name) => translateText(name, "fr"),
      }),
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <CmsPublicPageRenderer data={{ ...cms, locale: "fr" }} />
    </>
  );
}

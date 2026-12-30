"use client";

import { memo, Suspense, useState } from "react";
import Link from "next/link";
import PropertyBookingCTA from "@/components/public/PropertyBookingCTA";
import RoomGallery from "@/components/rooms/RoomGallery";
import { protectBrandNames } from "@/components/global/BrandText";
import { localizeImageAlt, translateText } from "@/lib/i18n/translations";
import type { PublicLocale } from "@/lib/i18n/config";
import {
  ArrowDown,
  ArrowRight,
  Bath,
  BedDouble,
  Car,
  ChevronRight,
  CigaretteOff,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Home,
  Languages,
  MapPin,
  MessageCircle,
  Minus,
  PawPrint,
  Phone,
  Plane,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Trees,
  Users,
  UtensilsCrossed,
  Wifi,
  Wind,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CmsSectionPayload, SurfaceTone } from "@/types/cms";
import type { CmsRenderData, CmsResolvedMedia } from "@/lib/cms/render-types";
import {
  resolveCollectionRecords,
  resolveLocalizedBody,
  resolveLocalizedItemText,
  resolveSectionRepeatableItems,
} from "@/lib/cms/section-items";
import PropertiesDirectory from "@/components/properties/PropertiesDirectory";
import GalleryGrid from "@/components/gallery/GalleryGrid";
import ContactEnquiryForm from "@/components/contact/ContactEnquiryForm";
import {
  buildRoomOptionsForProperty,
  DEFAULT_WHATSAPP_DIGITS,
  getTahitiTodayIso,
  type PropertyEnquiryOption,
} from "@/lib/contact-enquiry";

const ICON_MAP: Record<string, LucideIcon> = {
  Plane,
  UtensilsCrossed,
  Bath,
  Wind,
  Wifi,
  Car,
  Trees,
  Sparkles,
  ShieldCheck,
  Clock,
  MapPin,
  Phone,
  MessageCircle,
  Home,
  Compass,
  Sun,
  Languages,
  CigaretteOff,
  PawPrint,
  FileText,
};

function resolveToneClasses(tone?: string): { bg: string; isDark: boolean } {
  const t = (tone ?? "ivory") as SurfaceTone;
  switch (t) {
    case "white":
      return { bg: "bg-white text-[#232923]", isDark: false };
    case "vanilla":
      return { bg: "bg-[#E6D4B7]/35 text-[#232923]", isDark: false };
    case "forest":
      return { bg: "bg-[#263E32] text-[#F8F5EE]", isDark: true };
    case "ivory":
    default:
      return { bg: "bg-[#F8F5EE] text-[#232923]", isDark: false };
  }
}

function resolveSpacingClasses(spacing?: string): string {
  switch (spacing) {
    case "compact":
      return "py-8 md:py-12";
    case "generous":
      return "py-16 md:py-28 lg:py-32";
    case "default":
    default:
      return "py-12 md:py-20 lg:py-24";
  }
}

function resolveAspectClass(ratio?: string): string {
  switch (ratio) {
    case "4:5":
      return "aspect-[4/5]";
    case "16:10":
      return "aspect-[16/10]";
    case "square":
      return "aspect-square";
    case "4:3":
    default:
      return "aspect-[4/3]";
  }
}

function str(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function safeCta(v: unknown): { label: string; labelFr?: string; href: string; variant?: string } | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (typeof o.label !== "string" || !o.label.trim() || typeof o.href !== "string" || !o.href.trim()) {
    return null;
  }
  const href = o.href.trim();
  if (
    !(
      href.startsWith("/") ||
      href.startsWith("#") ||
      href.startsWith("https://") ||
      href.startsWith("http://") ||
      href.startsWith("tel:") ||
      href.startsWith("mailto:")
    )
  ) {
    return null;
  }
  return {
    label: o.label.trim(),
    labelFr: typeof o.labelFr === "string" && o.labelFr.trim() ? o.labelFr.trim() : undefined,
    href,
    variant: typeof o.variant === "string" ? o.variant : "primary",
  };
}

function CtaButton({
  cta,
  fallbackVariant = "primary",
  isPreview,
  locale = "en",
}: {
  cta: { label: string; href: string; variant?: string };
  fallbackVariant?: string;
  isPreview?: boolean;
  locale?: PublicLocale;
}) {
  const variant = cta.variant ?? fallbackVariant;
  const cls =
    variant === "vanilla"
      ? "bg-[#E6D4B7] hover:bg-[#F8F5EE] text-[#263E32] border border-[#E6D4B7]"
      : variant === "outline-light"
        ? "bg-[#263E32]/40 hover:bg-[#F8F5EE]/15 text-[#F8F5EE] border border-[#E6D4B7]/75"
        : variant === "outline-dark"
          ? "bg-transparent hover:bg-[#263E32]/5 text-[#263E32] border border-[#263E32]/40 hover:border-[#263E32]"
          : "bg-[#263E32] hover:bg-[#1C2F26] text-[#F8F5EE] border border-[#263E32]";

  const common = `inline-flex items-center justify-center rounded-[4px] px-7 py-3 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] transition-colors duration-200 ${cls}`;
  const label = protectBrandNames(translateText(cta.label, locale));

  if (isPreview) {
    return <span className={common}>{label}</span>;
  }
  if (/^https?:\/\/(booking|login)\.smoobu\.com\//i.test(cta.href)) {
    let internalHref = "/booking";
    try {
      const parsed = new URL(cta.href);
      const aptId = parsed.searchParams.get("apartmentId");
      if (aptId === "3589667") internalHref = "/booking?room=vanira-iti";
      else if (aptId === "3589666") internalHref = "/booking?room=vanira-nui";
    } catch {
      internalHref = "/booking";
    }
    return (
      <Link href={internalHref} className={common}>
        {cta.label}
      </Link>
    );
  }
  if (cta.href.startsWith("http://") || cta.href.startsWith("https://")) {
    return (
      <a href={cta.href} target="_blank" rel="noopener noreferrer" className={common}>
        {cta.label}
      </a>
    );
  }
  if (cta.href.startsWith("tel:") || cta.href.startsWith("mailto:") || cta.href.startsWith("#")) {
    return (
      <a href={cta.href} className={common}>
        {cta.label}
      </a>
    );
  }
  return (
    <Link href={cta.href} className={common}>
      {cta.label}
    </Link>
  );
}

function getMedia(
  mediaMap: Record<string, CmsResolvedMedia>,
  mediaAssetId: unknown
): CmsResolvedMedia | null {
  if (typeof mediaAssetId !== "string" || !mediaAssetId) return null;
  return mediaMap[mediaAssetId] ?? null;
}

export const CmsSectionRenderer = memo(function CmsSectionRenderer({
  section,
  data,
  isPreview = false,
  isFirstSection = false,
}: {
  section: CmsSectionPayload;
  data: CmsRenderData;
  isPreview?: boolean;
  isFirstSection?: boolean;
}) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(false);

  const locale: PublicLocale = data.locale ?? "en";
  const c = section.content ?? {};
  const tone = resolveToneClasses(str(c.tone, section.tone ?? "ivory"));
  const spacing = resolveSpacingClasses(str(c.spacing, "default"));
  const eyebrow = resolveLocalizedItemText(str(c.eyebrow), str(c.eyebrowFr), locale, translateText);
  const heading = resolveLocalizedItemText(str(c.heading), str(c.headingFr), locale, translateText);
  const subheading = resolveLocalizedItemText(str(c.subheading), str(c.subheadingFr), locale, translateText);
  const resolvedImageAlt = resolveLocalizedItemText(str(c.imageAlt), str(c.imageAltFr), locale, translateText);
  const rawPrimaryCta = safeCta(c.primaryCta);
  const rawSecondaryCta = safeCta(c.secondaryCta);
  const primaryCta = rawPrimaryCta
    ? {
        ...rawPrimaryCta,
        label: resolveLocalizedItemText(rawPrimaryCta.label, rawPrimaryCta.labelFr, locale, translateText),
      }
    : null;
  const secondaryCta = rawSecondaryCta
    ? {
        ...rawSecondaryCta,
        label: resolveLocalizedItemText(rawSecondaryCta.label, rawSecondaryCta.labelFr, locale, translateText),
      }
    : null;
  const primaryProp = data.activeProperty ?? data.primaryProperty;
  const activeRoom = data.activeRoom ?? null;
  const HeadingTag = isFirstSection ? "h1" : "h2";

  const sectionHeader = (align: "center" | "left" = "center") =>
    eyebrow || heading || subheading ? (
      <div
        className={`${
          align === "center" ? "text-center max-w-2xl mx-auto" : "max-w-2xl"
        } mb-8 md:mb-12`}
      >
        {eyebrow ? (
          <p
            className={`font-button text-xs uppercase tracking-[0.22em] font-medium mb-3 ${
              tone.isDark ? "text-[#E6D4B7]" : "text-[#263E32]"
            }`}
          >
            {protectBrandNames(eyebrow)}
          </p>
        ) : null}
        {heading ? (
          <HeadingTag
            className={`font-display text-[32px] sm:text-[40px] lg:text-[48px] font-normal leading-[1.12] tracking-[-0.01em] mb-3 ${
              tone.isDark ? "text-[#F8F5EE]" : "text-[#232923]"
            }`}
          >
            {protectBrandNames(heading)}
          </HeadingTag>
        ) : null}
        {subheading ? (
          <p
            className={`font-button text-[15px] sm:text-base leading-[1.7] ${
              tone.isDark ? "text-[#F8F5EE]/85" : "text-[#62685F]"
            }`}
          >
            {protectBrandNames(subheading)}
          </p>
        ) : null}
      </div>
    ) : null;

  switch (section.sectionType) {
    case "hero_full": {
      const heroMedia = getMedia(data.mediaMap, c.mediaAssetId) ?? {
        id: "fallback",
        url: "/images/lescale-vanille-exterior.webp",
        alt: str(c.imageAlt, "L'Escale Vanille in Fa'a'ā, Tahiti"),
      };
      const isHomepageHero = section.variant === "homepage";
      return (
        <section
          className={`relative w-full ${
            isHomepageHero
              ? isPreview
                ? "min-h-[540px] lg:min-h-[680px]"
                : "hero-full-height"
              : "min-h-[420px] max-h-[620px]"
          } flex flex-col justify-center items-center overflow-hidden pt-24 pb-16 sm:pt-28 sm:pb-20 bg-[#263E32]`}
        >
          <div className="absolute inset-0 z-0 pointer-events-none">
            <img
              src={heroMedia.url}
              alt={str(c.imageAlt, heroMedia.alt || heading)}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-[#16241D]/55 via-[#16241D]/20 to-transparent" />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 72% 55% at 50% 50%, rgba(22, 36, 29, 0.5) 0%, rgba(22, 36, 29, 0.2) 55%, rgba(22, 36, 29, 0.35) 100%)",
              }}
            />
          </div>
          <div className="relative z-10 mx-auto px-5 sm:px-6 md:px-8 text-center max-w-4xl">
            {eyebrow ? (
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.24em] text-[#E6D4B7] font-medium mb-4">
                {eyebrow}
              </p>
            ) : null}
            <HeadingTag className="font-display text-[38px] sm:text-6xl md:text-7xl text-[#F8F5EE] font-normal tracking-[-0.01em] leading-[1.08] mb-5 text-balance drop-shadow-[0_2px_14px_rgba(0,0,0,0.3)]">
              {heading || data.title}
            </HeadingTag>
            {subheading ? (
              <p className="font-button text-[15px] sm:text-base md:text-lg text-[#F8F5EE]/92 font-light leading-relaxed mb-8 max-w-xl mx-auto">
                {subheading}
              </p>
            ) : null}
            {primaryCta || secondaryCta ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                {primaryCta ? <CtaButton cta={primaryCta} fallbackVariant="vanilla" isPreview={isPreview} /> : null}
                {secondaryCta ? <CtaButton cta={secondaryCta} fallbackVariant="outline-light" isPreview={isPreview} /> : null}
              </div>
            ) : null}
          </div>
          {isHomepageHero ? (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10 text-[#E6D4B7]/90" aria-hidden="true">
              <ArrowDown className="w-5 h-5" strokeWidth={1.25} />
            </div>
          ) : null}
        </section>
      );
    }

    case "hero_minimal": {
      const splitMedia = section.variant === "split_photo" ? getMedia(data.mediaMap, c.mediaAssetId) : null;
      const breadcrumbLabel = resolveLocalizedItemText(
        str(c.breadcrumbLabel, heading || data.title),
        str(c.breadcrumbLabelFr),
        locale,
        translateText
      );
      const isLeft = section.variant === "breadcrumb_left" || str(c.alignment) === "left";
      return (
        <section className={`${tone.bg} pt-24 sm:pt-28 pb-10 md:pb-12`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
              <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
                <li>
                  {isPreview ? (
                    <span>Home</span>
                  ) : (
                    <Link href="/" className="hover:text-[#263E32] transition-colors">
                      Home
                    </Link>
                  )}
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
                </li>
                <li>
                  <span aria-current="page" className="font-medium text-[#263E32]">
                    {breadcrumbLabel}
                  </span>
                </li>
              </ol>
            </nav>

            {splitMedia ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-5 space-y-4">
                  {eyebrow ? (
                    <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
                      {eyebrow}
                    </p>
                  ) : null}
                  <HeadingTag className="font-display text-[36px] sm:text-[48px] lg:text-[58px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em]">
                    {heading || data.title}
                  </HeadingTag>
                  {subheading ? (
                    <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                      {subheading}
                    </p>
                  ) : null}
                  {primaryCta ? (
                    <div className="pt-2">
                      <CtaButton cta={primaryCta} isPreview={isPreview} />
                    </div>
                  ) : null}
                </div>
                <div className="lg:col-span-7">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] bg-[#E6D4B7]/30">
                    <img
                      src={splitMedia.url}
                      alt={str(c.imageAlt, splitMedia.alt || heading)}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className={`${isLeft ? "max-w-[820px]" : "max-w-[860px] mx-auto text-center"}`}>
                {eyebrow ? (
                  <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                    {eyebrow}
                  </p>
                ) : null}
                <HeadingTag className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
                  {heading || data.title}
                </HeadingTag>
                {subheading ? (
                  <p className={`font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl ${isLeft ? "" : "mx-auto"}`}>
                    {subheading}
                  </p>
                ) : null}
                {primaryCta || secondaryCta ? (
                  <div className={`mt-7 flex flex-wrap gap-3 ${isLeft ? "" : "justify-center"}`}>
                    {primaryCta ? <CtaButton cta={primaryCta} isPreview={isPreview} /> : null}
                    {secondaryCta ? <CtaButton cta={secondaryCta} fallbackVariant="outline-dark" isPreview={isPreview} /> : null}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "amenities_strip": {
      const { items: stripItems } = resolveSectionRepeatableItems(
        "amenities_strip",
        c,
        primaryProp
      );
      return (
        <section
          aria-label="Property amenities and highlights"
          className={`${tone.bg} border-b border-[#E6D4B7]/60 py-8 md:py-10`}
        >
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {stripItems.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-xs text-[#62685F]">
                  No visible items in this strip.
                </p>
              ) : null
            ) : (
              <ul
                role="list"
                className={`grid grid-cols-2 sm:grid-cols-3 ${
                  stripItems.length >= 6 ? "lg:grid-cols-6" : "lg:grid-cols-4"
                } gap-y-6 gap-x-4 lg:gap-0 lg:divide-x lg:divide-[#E6D4B7]/55`}
              >
                {stripItems.map((item, idx) => {
                  const Icon = ICON_MAP[str(item.icon, "Sparkles")] ?? Sparkles;
                  const label = resolveLocalizedItemText(
                    item.label || item.title,
                    item.labelFr || item.titleFr,
                    locale,
                    translateText
                  );
                  return (
                    <li
                      key={str(item.id, `hl-${idx}`)}
                      className="flex flex-col items-center justify-center text-center gap-2.5 px-3 py-1"
                    >
                      <Icon className="w-7 h-7 text-[#263E32] shrink-0" strokeWidth={1.35} aria-hidden="true" />
                      <span className="font-button text-[13px] sm:text-sm font-medium text-[#232923] leading-snug">
                        {protectBrandNames(label)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      );
    }

    case "editorial_split": {
      const img = getMedia(data.mediaMap, c.mediaAssetId);
      const resolvedBody = resolveLocalizedBody(c.body, c.bodyFr, locale, translateText);
      const bodyParagraphs =
        resolvedBody.length > 0
          ? resolvedBody
          : subheading
            ? [subheading]
            : [];
      const imgLeft = str(c.imagePosition, "right") === "left";
      const aspect = resolveAspectClass(str(c.aspectRatio, "4:5"));

      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1240px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
              <div className={`lg:col-span-6 space-y-5 ${imgLeft ? "lg:order-2" : "lg:order-1"}`}>
                {eyebrow ? (
                  <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
                    {eyebrow}
                  </p>
                ) : null}
                {heading ? (
                  <HeadingTag className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] tracking-[-0.01em]">
                    {heading}
                  </HeadingTag>
                ) : null}
                <div className="space-y-4 font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                  {bodyParagraphs.map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
                {primaryCta ? (
                  <div className="pt-2">
                    <CtaButton cta={primaryCta} fallbackVariant="outline-dark" isPreview={isPreview} />
                  </div>
                ) : null}
              </div>
              <div className={`lg:col-span-6 ${imgLeft ? "lg:order-1" : "lg:order-2"}`}>
                {img ? (
                  <div className={`relative w-full ${aspect} rounded-[6px] overflow-hidden bg-[#E6D4B7]/30`}>
                    <img
                      src={img.url}
                      alt={resolvedImageAlt || img.alt || heading}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div className={`flex items-center justify-center ${aspect} rounded-[6px] border border-dashed border-[#D8CBB3] bg-white/60 text-xs text-[#62685F]`}>
                    Select an image in Section Settings
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "property_showcase": {
      const prop = primaryProp;
      if (!prop) return null;
      const sectionPadding = isFirstSection
        ? "pt-24 sm:pt-28 lg:pt-32 pb-12 md:pb-16"
        : spacing;
      return (
        <section className={`${tone.bg} ${sectionPadding}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-4">
                <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
                  {eyebrow || [prop.city, prop.region].filter(Boolean).join(" · ") || "FRENCH POLYNESIA"}
                </p>
                <HeadingTag className="font-display text-[36px] sm:text-[48px] text-[#232923] font-normal leading-[1.08]">
                  {heading || prop.name}
                </HeadingTag>
                <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                  {subheading || prop.shortDescription || prop.fullDescription || ""}
                </p>
              </div>
              {prop.heroImage ? (
                <div className="lg:col-span-6">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] bg-[#E6D4B7]/30">
                    <img
                      src={prop.heroImage.url}
                      alt={prop.heroImage.alt || prop.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      );
    }

    case "property_grid": {
      const { items: shownProperties } = resolveCollectionRecords(data.properties, c);
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {shownProperties.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-sm text-[#62685F]">
                  No properties selected for this section.
                </p>
              ) : null
            ) : (
              <PropertiesDirectory properties={shownProperties} />
            )}
          </div>
        </section>
      );
    }

    case "room_showcase": {
      if (section.variant === "detail_header" && activeRoom) {
        return (
          <section className={`${tone.bg} pt-24 sm:pt-28 pb-10 md:pb-12`}>
            <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-4">
                  <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium">
                    {eyebrow || "APARTMENT"}
                  </p>
                  <HeadingTag className="font-display text-[36px] sm:text-[48px] text-[#232923] font-normal leading-[1.08]">
                    {heading || activeRoom.name}
                  </HeadingTag>
                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                    {subheading || activeRoom.fullDescription || activeRoom.shortDescription || ""}
                  </p>
                  <div className="flex flex-wrap gap-4 text-sm font-button text-[#232923] pt-2">
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                      Up to {activeRoom.maxGuests} guests
                    </span>
                    {activeRoom.bedConfiguration ? (
                      <span className="inline-flex items-center gap-1.5">
                        <BedDouble className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                        {activeRoom.bedConfiguration}
                      </span>
                    ) : null}
                  </div>
                  {primaryProp && !isPreview ? (
                    <div className="flex flex-wrap items-center gap-3 pt-3">
                      <PropertyBookingCTA
                        propertySlug={primaryProp.slug}
                        roomSlug={activeRoom.slug}
                        bookingMode={primaryProp.bookingMode}
                        smoobuBookingUrl={primaryProp.smoobuBookingUrl}
                        smoobuEmbedUrl={primaryProp.smoobuEmbedUrl}
                        roomBookingUrlOverride={activeRoom.bookingUrlOverride}
                        verifiedSmoobuApartmentId={activeRoom.verifiedSmoobuApartmentId}
                        bookingCtaLabel={primaryProp.bookingCtaLabel}
                      />
                      {primaryProp.enquiryFallbackEnabled ? (
                        <Link
                          href={`/contact?property=${encodeURIComponent(primaryProp.slug)}&room=${encodeURIComponent(activeRoom.slug)}#enquiry-form`}
                          className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/40 hover:border-[#263E32] px-6 py-3.5 text-xs sm:text-[13px] font-button font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors"
                        >
                          Send Enquiry
                        </Link>
                      ) : null}
                    </div>
                  ) : null}
                  {primaryProp ? (
                    <nav
                      aria-label={
                        locale === "fr"
                          ? "Liens utiles pour votre séjour"
                          : "Helpful stay links"
                      }
                      className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-[#E6D4B7]/60 text-xs font-button"
                    >
                      {primaryProp.rooms
                        .filter((r) => r.slug !== activeRoom.slug)
                        .slice(0, 1)
                        .map((otherRoom) => (
                          <span
                            key={otherRoom.id}
                            className="font-medium text-[#263E32] underline underline-offset-4"
                          >
                            {locale === "fr" ? "Comparer avec " : "Compare with "}
                            {protectBrandNames(otherRoom.name)}
                          </span>
                        ))}
                      <span className="font-medium text-[#62685F] underline underline-offset-4">
                        {locale === "fr"
                          ? "Tous les appartements"
                          : "All Apartments"}
                      </span>
                      <span className="font-medium text-[#62685F] underline underline-offset-4">
                        {activeRoom.slug === "vanira-iti"
                          ? locale === "fr"
                            ? "Guide d'arrivée & escale aéroport"
                            : "Airport Arrival & Layover Guide"
                          : locale === "fr"
                            ? "Découvrir Tahiti & attractions locales"
                            : "Tahiti Travel & Local Attractions"}
                      </span>
                    </nav>
                  ) : null}
                </div>
                {(() => {
                  const gallerySource =
                    data.activeRoomGallery && data.activeRoomGallery.length > 0
                      ? data.activeRoomGallery
                      : activeRoom.heroImage
                        ? [activeRoom.heroImage]
                        : [];
                  if (gallerySource.length === 0) return null;
                  return (
                    <div className="lg:col-span-6">
                      <RoomGallery
                        images={gallerySource.map((img) => ({
                          src: img.url,
                          alt: localizeImageAlt(img.alt || activeRoom.name, locale),
                          caption: img.caption ?? null,
                        }))}
                        roomName={activeRoom.name}
                        variant="compact-carousel"
                      />
                    </div>
                  );
                })()}
              </div>
            </div>
          </section>
        );
      }

      const rooms = primaryProp?.rooms ?? [];
      const propSlug = primaryProp?.slug ?? "lescale-vanille";
      const maxItems = typeof c.maxItems === "number" ? c.maxItems : 4;
      const { items: shownRooms } = resolveCollectionRecords(rooms, c, { maxItems });

      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 md:mb-14 gap-5">
              <div className="max-w-2xl">
                {eyebrow ? (
                  <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                    {eyebrow}
                  </p>
                ) : null}
                {heading ? (
                  <HeadingTag className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3">
                    {heading}
                  </HeadingTag>
                ) : null}
                {subheading ? (
                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                    {subheading}
                  </p>
                ) : null}
              </div>
              {primaryCta || secondaryCta ? (
                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  {secondaryCta ? <CtaButton cta={secondaryCta} fallbackVariant="outline-dark" isPreview={isPreview} /> : null}
                  {primaryCta ? <CtaButton cta={primaryCta} fallbackVariant="outline-dark" isPreview={isPreview} /> : null}
                </div>
              ) : null}
            </div>

            <div className="space-y-12 lg:space-y-16">
              {shownRooms.map((room, index) => {
                const isEven = index % 2 === 0;
                const roomHref = `/properties/${propSlug}/rooms/${room.slug}`;
                return (
                  <article
                    key={room.id}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center"
                  >
                    <div className={`lg:col-span-7 ${isEven ? "lg:order-1" : "lg:order-2"}`}>
                      <div className="relative block w-full aspect-[4/3] rounded-[6px] overflow-hidden bg-[#F8F5EE]">
                        {room.heroImage ? (
                          <img
                            src={room.heroImage.url}
                            alt={localizeImageAlt(room.heroImage.alt || room.name, locale)}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                    </div>
                    <div className={`lg:col-span-5 space-y-4 ${isEven ? "lg:order-2" : "lg:order-1"}`}>
                      <h3 className="font-display text-[28px] sm:text-[34px] text-[#232923] font-normal leading-[1.18]">
                        {room.name}
                      </h3>
                      <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                        {room.shortDescription}
                      </p>
                      <div className="flex flex-wrap gap-4 py-3 border-y border-[#E6D4B7]/60 text-[13px] sm:text-sm font-button text-[#232923]">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                          Up to {room.maxGuests} guests
                        </span>
                        {room.bedConfiguration ? (
                          <span className="inline-flex items-center gap-1.5">
                            <BedDouble className="w-4 h-4 text-[#263E32]" aria-hidden="true" />
                            {room.bedConfiguration}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 pt-1">
                        {isPreview ? (
                          <span className="inline-flex items-center justify-center bg-[#263E32] text-[#F8F5EE] rounded-[4px] px-6 py-3 text-xs font-button font-semibold uppercase tracking-[0.14em]">
                            Check Availability
                          </span>
                        ) : (
                          <>
                            <PropertyBookingCTA
                              propertySlug={propSlug}
                              roomSlug={room.slug}
                              bookingMode={primaryProp?.bookingMode ?? "enquiry_only"}
                              smoobuBookingUrl={primaryProp?.smoobuBookingUrl}
                              smoobuEmbedUrl={primaryProp?.smoobuEmbedUrl}
                              roomBookingUrlOverride={room.bookingUrlOverride}
                              verifiedSmoobuApartmentId={room.verifiedSmoobuApartmentId}
                              bookingCtaLabel={primaryProp?.bookingCtaLabel}
                              className="px-6 py-3 text-xs"
                            />
                            <Link
                              href={`/contact?property=${encodeURIComponent(propSlug)}&room=${encodeURIComponent(room.slug)}#enquiry-form`}
                              className="font-button text-xs font-medium uppercase tracking-[0.12em] text-[#62685F] hover:text-[#263E32] underline underline-offset-4"
                            >
                              Enquire
                            </Link>
                            <Link
                              href={roomHref}
                              className="font-button text-xs font-medium uppercase tracking-[0.12em] text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5"
                            >
                              Explore Apartment
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "room_listing": {
      const { items: rooms } = resolveCollectionRecords(primaryProp?.rooms ?? [], c);
      const propSlug = primaryProp?.slug ?? "lescale-vanille";
      return (
        <section id="apartments" className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {rooms.length === 0 ? (
              <p className="text-center font-button text-sm text-[#62685F]">
                No published apartments are listed yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
                {rooms.map((room) => (
                  <article
                    key={room.id}
                    id={room.slug}
                    className="flex flex-col overflow-hidden rounded-[6px] border border-[#E6D4B7]/70 bg-white"
                  >
                    {room.heroImage ? (
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F8F5EE]">
                        <img
                          src={room.heroImage.url}
                          alt={localizeImageAlt(room.heroImage.alt || room.name, locale)}
                          loading="lazy"
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="p-6 flex flex-col flex-1 gap-3">
                      <h3 className="font-display text-[28px] text-[#232923] font-normal leading-tight">
                        {room.name}
                      </h3>
                      <p className="font-button text-sm text-[#62685F] leading-[1.65]">
                        {room.shortDescription || room.fullDescription}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs font-button text-[#232923] pt-1">
                        <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#F8F5EE] px-2.5 py-1">
                          <Users className="w-3.5 h-3.5 text-[#263E32]" aria-hidden="true" />
                          Up to {room.maxGuests} guests
                        </span>
                        {room.bedConfiguration ? (
                          <span className="inline-flex items-center gap-1 rounded-[4px] bg-[#F8F5EE] px-2.5 py-1">
                            <BedDouble className="w-3.5 h-3.5 text-[#263E32]" aria-hidden="true" />
                            {room.bedConfiguration}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-auto pt-4 flex flex-wrap gap-3">
                        {isPreview ? (
                          <span className="inline-flex items-center justify-center rounded-[4px] bg-[#263E32] px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#F8F5EE]">
                            Check Availability
                          </span>
                        ) : (
                          <>
                            <PropertyBookingCTA
                              propertySlug={propSlug}
                              roomSlug={room.slug}
                              bookingMode={primaryProp?.bookingMode ?? "enquiry_only"}
                              smoobuBookingUrl={primaryProp?.smoobuBookingUrl}
                              smoobuEmbedUrl={primaryProp?.smoobuEmbedUrl}
                              roomBookingUrlOverride={room.bookingUrlOverride}
                              verifiedSmoobuApartmentId={room.verifiedSmoobuApartmentId}
                              bookingCtaLabel={primaryProp?.bookingCtaLabel}
                              className="px-5 py-2.5 text-xs"
                            />
                            <Link
                              href={`/properties/${propSlug}/rooms/${room.slug}`}
                              className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/40 hover:border-[#263E32] px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#263E32]"
                            >
                              View Details
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "highlights_grid":
    case "featured_content": {
      const isPhoto = section.variant === "photo_cards" || section.variant === "editorial_rows";
      const { items: cardItems } = resolveSectionRepeatableItems(
        section.sectionType,
        c,
        primaryProp
      );
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {cardItems.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-sm text-[#62685F]">
                  No visible cards in this section.
                </p>
              ) : null
            ) : (
              <div
                className={
                  section.variant === "editorial_rows"
                    ? "space-y-12"
                    : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7"
                }
              >
                {cardItems.map((item, idx) => {
                  const media = getMedia(data.mediaMap, item.mediaAssetId);
                  const Icon = ICON_MAP[str(item.icon, "Sparkles")] ?? Sparkles;
                  const linkHref = str(item.linkHref);
                  const itemTitle = resolveLocalizedItemText(item.title, item.titleFr, locale, translateText);
                  const itemDesc = resolveLocalizedItemText(item.description, item.descriptionFr, locale, translateText);
                  const linkLabel = resolveLocalizedItemText(item.linkLabel, item.linkLabelFr, locale, translateText);

                  if (section.variant === "editorial_rows") {
                    const reverse = idx % 2 === 1;
                    return (
                      <article
                        key={str(item.id, `fe-${idx}`)}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-center"
                      >
                        <div className={`lg:col-span-6 ${reverse ? "lg:order-2" : "lg:order-1"}`}>
                          {media ? (
                            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] bg-[#E6D4B7]/30">
                              <img src={media.url} alt={str(item.imageAlt, media.alt || itemTitle)} loading="lazy" className="h-full w-full object-cover" />
                            </div>
                          ) : null}
                        </div>
                        <div className={`lg:col-span-6 space-y-4 ${reverse ? "lg:order-1" : "lg:order-2"}`}>
                          <h3 className="font-display text-[28px] sm:text-[34px] text-[#232923] font-normal leading-tight">
                            {protectBrandNames(itemTitle)}
                          </h3>
                          <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                            {protectBrandNames(itemDesc)}
                          </p>
                          {linkHref && linkLabel ? (
                            isPreview ? (
                              <span className="inline-flex items-center gap-1.5 font-button text-xs font-semibold uppercase tracking-[0.12em] text-[#263E32] border-b border-[#263E32]/40 pb-0.5">
                                {protectBrandNames(linkLabel)}
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </span>
                            ) : (
                              <Link
                                href={linkHref}
                                className="inline-flex items-center gap-1.5 font-button text-xs font-semibold uppercase tracking-[0.12em] text-[#263E32] border-b border-[#263E32]/40 pb-0.5"
                              >
                                {protectBrandNames(linkLabel)}
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            )
                          ) : null}
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={str(item.id, `card-${idx}`)}
                      className={`flex flex-col ${
                        isPhoto ? "" : "rounded-[6px] border border-[#E6D4B7]/65 bg-white p-6"
                      }`}
                    >
                      {isPhoto && media ? (
                        <div className="relative w-full aspect-[4/5] rounded-[6px] overflow-hidden bg-[#E6D4B7]/30 mb-5">
                          <img
                            src={media.url}
                            alt={str(item.imageAlt, media.alt || itemTitle)}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : !isPhoto ? (
                        <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#263E32]/10 text-[#263E32]">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                      ) : null}
                      <h3 className="font-display text-[24px] sm:text-[26px] text-[#232923] font-normal leading-[1.2] mb-2.5">
                        {protectBrandNames(itemTitle)}
                      </h3>
                      <p className="font-button text-[15px] text-[#62685F] leading-[1.68] mb-4">
                        {protectBrandNames(itemDesc)}
                      </p>
                      {linkHref && linkLabel ? (
                        <div className="mt-auto">
                          {isPreview ? (
                            <span className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 pb-0.5 inline-flex items-center gap-1.5">
                              {protectBrandNames(linkLabel)}
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                          ) : (
                            <Link
                              href={linkHref}
                              className="font-button text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 inline-flex items-center gap-1.5"
                            >
                              {protectBrandNames(linkLabel)}
                              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "amenities_grid": {
      const rawAmenities = activeRoom?.amenities?.length
        ? activeRoom.amenities
        : primaryProp?.amenities ?? [];
      const { items: sourceAmenities } = resolveCollectionRecords(rawAmenities, c);
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {sourceAmenities.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-sm text-[#62685F]">
                  No amenities selected for this section.
                </p>
              ) : null
            ) : (
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {sourceAmenities.map((amenity) => (
                  <li
                    key={amenity.id}
                    className="flex items-center gap-3 rounded-[6px] border border-[#E6D4B7]/65 bg-white px-4 py-3.5"
                  >
                    <Sparkles className="h-4 w-4 text-[#263E32] shrink-0" aria-hidden="true" />
                    <span className="font-button text-sm font-medium text-[#232923]">
                      {amenity.name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      );
    }

    case "gallery_preview": {
      const maxItems = typeof c.maxItems === "number" ? c.maxItems : 5;
      const { items: photos } = resolveCollectionRecords(data.gallery.items, c, {
        maxItems,
      });
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 md:mb-12 gap-5">
              <div className="max-w-2xl">
                {eyebrow ? (
                  <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
                    {eyebrow}
                  </p>
                ) : null}
                {heading ? (
                  <HeadingTag className="font-display text-[32px] sm:text-[40px] lg:text-[48px] text-[#232923] font-normal leading-[1.12] mb-3">
                    {heading}
                  </HeadingTag>
                ) : null}
                {subheading ? (
                  <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                    {subheading}
                  </p>
                ) : null}
              </div>
              {primaryCta ? <CtaButton cta={primaryCta} fallbackVariant="outline-dark" isPreview={isPreview} /> : null}
            </div>
            <div className={`grid grid-cols-2 ${photos.length >= 4 ? "lg:grid-cols-5" : "lg:grid-cols-3"} gap-3 sm:gap-4`}>
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-[6px] bg-[#E6D4B7]/30"
                >
                  <img
                    src={photo.src}
                    alt={localizeImageAlt(photo.alt, locale)}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "gallery_filterable": {
      const { items: shownGallery } = resolveCollectionRecords(data.gallery.items, c);
      return (
        <section aria-label="Photo gallery" className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 md:px-8">
            {sectionHeader()}
            <GalleryGrid
              items={shownGallery.map((item) => ({
                id: item.id,
                src: item.src,
                alt: localizeImageAlt(item.alt, locale),
                caption: item.caption,
                category: item.categoryName,
                featured: item.featured,
                propertySlug: item.propertySlug,
                propertyName: item.propertyName,
              }))}
              properties={c.showPropertyFilter === false ? undefined : data.gallery.properties}
            />
          </div>
        </section>
      );
    }

    case "experiences_grid": {
      const maxItems = typeof c.maxItems === "number" ? c.maxItems : 6;
      const { items: shown } = resolveCollectionRecords(data.experiences, c, {
        maxItems,
      });
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
              {shown.map((exp) => (
                <article key={exp.id} className="flex flex-col">
                  {exp.image ? (
                    <div className="relative aspect-[4/3] w-full rounded-[6px] overflow-hidden bg-[#F8F5EE] mb-4">
                      <img src={exp.image.url} alt={exp.image.alt || exp.title} loading="lazy" className="h-full w-full object-cover" />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    {exp.distanceLabel ? (
                      <span className="inline-flex items-center gap-1.5 font-button text-xs font-medium text-[#263E32] bg-[#E6D4B7]/40 px-2.5 py-1 rounded-[4px]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {exp.distanceLabel}
                      </span>
                    ) : null}
                    {exp.category ? (
                      <span className="font-button text-xs text-[#62685F]">{exp.category}</span>
                    ) : null}
                  </div>
                  <h3 className="font-display text-[24px] text-[#232923] font-normal leading-snug mb-2">
                    {exp.title}
                  </h3>
                  <p className="font-button text-sm sm:text-[15px] text-[#62685F] leading-[1.65]">
                    {exp.description}
                  </p>
                </article>
              ))}
            </div>
            {primaryCta ? (
              <div className="mt-10 text-center">
                <CtaButton cta={primaryCta} fallbackVariant="outline-dark" isPreview={isPreview} />
              </div>
            ) : null}
          </div>
        </section>
      );
    }

    case "reviews_grid": {
      const maxItems = typeof c.maxItems === "number" ? c.maxItems : 3;
      const { items: shown } = resolveCollectionRecords(data.reviews, c, {
        maxItems,
      });
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {shown.map((review) => {
                const stars = Math.max(1, Math.min(5, Math.round(review.rating > 5 ? review.rating / 2 : review.rating)));
                return (
                  <article
                    key={review.id}
                    className="bg-[#F8F5EE] border border-[#E6D4B7]/65 rounded-[6px] p-6 sm:p-8 flex flex-col justify-between"
                  >
                    <div>
                      <div
                        className="flex items-center gap-1 mb-4"
                        role="img"
                        aria-label={
                          locale === "fr"
                            ? `${stars} étoiles sur 5`
                            : `${stars} out of 5 stars`
                        }
                      >
                        {Array.from({ length: stars }).map((_, idx) => (
                          <Star
                            key={idx}
                            className="w-4 h-4 fill-[#263E32] text-[#263E32]"
                            aria-hidden="true"
                            focusable="false"
                          />
                        ))}
                      </div>
                      <h3 className="font-display text-[22px] sm:text-[24px] text-[#232923] font-normal leading-snug mb-3">
                        {review.title}
                      </h3>
                      <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                        &ldquo;{review.quote}&rdquo;
                      </p>
                    </div>
                    <div className="pt-5 mt-6 border-t border-[#E6D4B7]/60 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-button text-xs font-medium text-[#232923]">
                        {review.author}
                      </span>
                      <span className="font-button text-xs font-medium text-[#263E32] bg-[#E6D4B7]/45 px-2.5 py-1 rounded-[4px]">
                        {review.source}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "faq_accordion": {
      const scope = str(c.faqScope, "home");
      const scopedFaqs =
        scope === "all"
          ? data.faqs
          : data.faqs.filter((f) => f.pageScope === scope || f.pageScope === "all");
      const baseFaqs = scopedFaqs.length > 0 ? scopedFaqs : data.faqs;
      const { items: resolvedFaqs, mode: faqMode } = resolveCollectionRecords(
        baseFaqs,
        c
      );
      const displayFaqs =
        faqMode === "auto" && scopedFaqs.length === 0
          ? resolvedFaqs.slice(0, 6)
          : resolvedFaqs;

      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
              {displayFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div key={item.id}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqId((cur) => (cur === item.id ? null : item.id))}
                        className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <span className="font-button text-[16px] font-medium text-[#232923]">
                          {item.question}
                        </span>
                        <span className="text-[#263E32] shrink-0" aria-hidden="true">
                          {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                        </span>
                      </button>
                    </h3>
                    {isOpen ? (
                      <div className="pb-5 pr-8 space-y-2">
                        <p className="font-button text-[15px] text-[#62685F] leading-[1.7]">
                          {item.answer}
                        </p>
                        {item.ctaHref && item.ctaLabel && !isPreview ? (
                          <Link href={item.ctaHref} className="inline-block font-button text-xs font-medium text-[#263E32] border-b border-[#263E32]/40">
                            {item.ctaLabel}
                          </Link>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      );
    }

    case "policies_grid": {
      const { items: policyItems } = resolveSectionRepeatableItems(
        "policies_grid",
        c,
        primaryProp
      );
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {policyItems.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-sm text-[#62685F]">
                  No visible policy cards in this section.
                </p>
              ) : null
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {policyItems.map((pol, idx) => {
                  const Icon = pol.icon ? ICON_MAP[pol.icon] ?? null : null;
                  const polTitle = resolveLocalizedItemText(pol.title, pol.titleFr, locale, translateText);
                  const polDesc = resolveLocalizedItemText(
                    pol.description,
                    pol.descriptionFr,
                    locale,
                    translateText
                  );
                  return (
                    <article
                      key={str(pol.id, `pol-${idx}`)}
                      className="rounded-[6px] border border-[#E6D4B7]/65 bg-white p-6 space-y-2"
                    >
                      <div className="flex items-start gap-2.5">
                        {Icon ? (
                          <Icon
                            className="h-4 w-4 text-[#263E32] shrink-0 mt-1.5"
                            aria-hidden="true"
                          />
                        ) : null}
                        <h3 className="font-display text-[22px] text-[#232923] font-normal">
                          {protectBrandNames(polTitle)}
                        </h3>
                      </div>
                      <p className="font-button text-sm text-[#62685F] leading-[1.65]">
                        {protectBrandNames(polDesc)}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "location_map": {
      const address = [
        primaryProp?.addressLine,
        [primaryProp?.postalCode, primaryProp?.city].filter(Boolean).join(" "),
        primaryProp?.region,
      ]
        .filter(Boolean)
        .join(", ") || "2 Aroa Aline, 98702 Fa'a'ā, Tahiti, French Polynesia";
      const mapsUrl =
        primaryProp?.googleMapsUrl ??
        "https://maps.google.com/?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia";

      return (
        <section id="location-map" className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            <div className="rounded-[6px] border border-[#E6D4B7]/70 bg-white p-6 sm:p-8 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <p className="inline-flex items-start gap-2.5 font-button text-sm sm:text-[15px] text-[#232923]">
                  <MapPin className="w-4 h-4 text-[#263E32] shrink-0 mt-1" aria-hidden="true" />
                  <span>{address}</span>
                </p>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-[4px] bg-[#263E32] px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#F8F5EE]"
                  >
                    Get Directions
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowMap((v) => !v)}
                    className="rounded-[4px] border border-[#263E32]/40 px-5 py-2.5 text-xs font-button font-semibold uppercase tracking-[0.12em] text-[#263E32] cursor-pointer"
                  >
                    {showMap ? "Hide Map" : "Load Map"}
                  </button>
                </div>
              </div>
              {showMap && !isPreview ? (
                <div className="w-full h-[300px] overflow-hidden rounded-[4px] border border-[#E6D4B7]/60">
                  <iframe
                    src="https://maps.google.com/maps?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia&t=&z=15&ie=UTF8&iwloc=&output=embed"
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    title="Map showing L'Escale Vanille location"
                  />
                </div>
              ) : null}
            </div>
          </div>
        </section>
      );
    }

    case "contact_info": {
      const { items: contactItems } = resolveSectionRepeatableItems(
        "contact_info",
        c,
        primaryProp
      );
      return (
        <section className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            {contactItems.length === 0 ? (
              isPreview ? (
                <p className="text-center font-button text-sm text-[#62685F]">
                  No visible contact cards in this section.
                </p>
              ) : null
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {contactItems.map((item, idx) => {
                  const Icon = ICON_MAP[str(item.icon, "MessageCircle")] ?? MessageCircle;
                  const itemTitle = resolveLocalizedItemText(item.title, item.titleFr, locale, translateText);
                  const itemDesc = resolveLocalizedItemText(
                    item.description,
                    item.descriptionFr,
                    locale,
                    translateText
                  );
                  const linkLabel = resolveLocalizedItemText(
                    item.linkLabel,
                    item.linkLabelFr,
                    locale,
                    translateText
                  );
                  const linkHref = str(item.linkHref).trim();
                  const isExternal =
                    linkHref.startsWith("https://") || linkHref.startsWith("http://");
                  const isDirect =
                    linkHref.startsWith("tel:") ||
                    linkHref.startsWith("mailto:") ||
                    linkHref.startsWith("#");
                  return (
                    <div
                      key={str(item.id, `contact-${idx}`)}
                      className="rounded-[6px] border border-[#E6D4B7]/70 bg-white p-6 space-y-2"
                    >
                      <Icon className="h-5 w-5 text-[#263E32]" aria-hidden="true" />
                      <h3 className="font-display text-[22px] text-[#232923]">
                        {protectBrandNames(itemTitle)}
                      </h3>
                      {itemDesc ? (
                        <p className="font-button text-sm text-[#62685F]">
                          {protectBrandNames(itemDesc)}
                        </p>
                      ) : null}
                      {linkHref && linkLabel ? (
                        isPreview ? (
                          <span className="inline-block font-button text-sm font-semibold text-[#263E32] underline">
                            {protectBrandNames(linkLabel)}
                          </span>
                        ) : isExternal ? (
                          <a
                            href={linkHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block font-button text-sm font-semibold text-[#263E32] underline"
                          >
                            {protectBrandNames(linkLabel)}
                          </a>
                        ) : isDirect ? (
                          <a
                            href={linkHref}
                            className="inline-block font-button text-sm font-semibold text-[#263E32] underline"
                          >
                            {protectBrandNames(linkLabel)}
                          </a>
                        ) : (
                          <Link
                            href={linkHref}
                            className="inline-block font-button text-sm font-semibold text-[#263E32] underline"
                          >
                            {protectBrandNames(linkLabel)}
                          </Link>
                        )
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      );
    }

    case "contact_enquiry_form": {
      const enquiryOptions: PropertyEnquiryOption[] = data.properties.map((p) => ({
        slug: p.slug,
        name: p.name,
        phone: p.phone ?? "+689 89 73 55 76",
        phoneDigits: p.phoneDigits ?? DEFAULT_WHATSAPP_DIGITS,
        rooms: buildRoomOptionsForProperty(
          p.rooms.map((r: { slug: string; name: string; maxGuests: number }) => ({
            slug: r.slug,
            name: r.name,
            maxGuests: r.maxGuests,
          }))
        ),
      }));
      return (
        <section id="enquiry-form" className={`${tone.bg} ${spacing}`}>
          <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
            {sectionHeader()}
            <div className="rounded-[6px] border border-[#E6D4B7]/70 bg-white p-6 sm:p-8">
              <Suspense fallback={<div className="py-8 text-center text-sm text-[#62685F]">Loading enquiry form…</div>}>
                <ContactEnquiryForm
                  initialTodayIso={getTahitiTodayIso()}
                  properties={enquiryOptions.length > 0 ? enquiryOptions : undefined}
                />
              </Suspense>
            </div>
          </div>
        </section>
      );
    }

    case "cta_band":
    default: {
      return (
        <section className={`${tone.bg} ${spacing} border-t border-[#E6D4B7]/20`}>
          <div className="max-w-[760px] mx-auto px-5 sm:px-6 text-center">
            {eyebrow ? (
              <p className={`font-button text-xs uppercase tracking-[0.22em] font-medium mb-3 ${tone.isDark ? "text-[#E6D4B7]" : "text-[#263E32]"}`}>
                {eyebrow}
              </p>
            ) : null}
            {heading ? (
              <HeadingTag className={`font-display text-[32px] sm:text-[44px] lg:text-[52px] font-normal leading-[1.1] mb-4 ${tone.isDark ? "text-[#F8F5EE]" : "text-[#232923]"}`}>
                {heading}
              </HeadingTag>
            ) : null}
            {subheading ? (
              <p className={`font-button text-[15px] sm:text-base leading-[1.7] max-w-xl mx-auto mb-8 ${tone.isDark ? "text-[#F8F5EE]/85" : "text-[#62685F]"}`}>
                {subheading}
              </p>
            ) : null}
            {primaryCta || secondaryCta ? (
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
                {primaryCta ? (
                  <CtaButton cta={primaryCta} fallbackVariant={tone.isDark ? "vanilla" : "primary"} isPreview={isPreview} />
                ) : null}
                {secondaryCta ? (
                  <CtaButton cta={secondaryCta} fallbackVariant={tone.isDark ? "outline-light" : "outline-dark"} isPreview={isPreview} />
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
      );
    }
  }
});

import {
  experiences,
  gallery,
  propertyDetails,
  propertyPolicies,
  reviews,
  rooms,
  siteSeoDefaults,
} from "@/data/content";
import type {
  PublicBrandSettings,
  PublicExperiencesData,
  PublicGalleryData,
  PublicNavigation,
  PublicPropertyCard,
  PublicPropertyDetail,
  PublicRoomSummary,
} from "@/types/domain";

/**
 * Explicit static fallback builders.
 *
 * Used ONLY when Supabase public environment variables are not configured
 * (e.g. offline local dev without `.env.local`).
 *
 * NEVER called when Supabase IS configured and returns `0` rows for a missing,
 * draft, or archived property/room — preventing deleted/unpublished content from
 * reappearing unexpectedly.
 */

export const DEFAULT_PUBLIC_NAVIGATION: PublicNavigation = {
  header: [
    { label: "Home", href: "/" },
    { label: "Our Properties", href: "/properties" },
    { label: "Rooms", href: "/rooms" },
    { label: "Island Experiences", href: "/experiences" },
    { label: "Gallery", href: "/gallery" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  footerExplore: [
    { label: "Home", href: "/" },
    { label: "Our Properties", href: "/properties" },
    { label: "Rooms & Accommodation", href: "/rooms" },
    { label: "Island Experiences", href: "/experiences" },
    { label: "Gallery", href: "/gallery" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  footerLegal: [
    { label: "About", href: "/about" },
    { label: "Accommodation", href: "/rooms" },
    { label: "Experiences", href: "/experiences" },
    { label: "Contact & Policies", href: "/contact" },
  ],
};

export const DEFAULT_BRAND_SETTINGS: PublicBrandSettings = {
  brandName: "L'Escale Vanille",
  siteName: siteSeoDefaults.siteName,
  propertyType: propertyDetails.propertyType,
  languagesLabel: propertyDetails.languages,
  tagline: propertyDetails.tagline,
  bookingComReview: {
    rating: 8.2,
    reviewCount: 184,
    listingUrl: "https://www.booking.com/hotel/pf/appartement-f2.en-gb.html",
    enabled: true,
  },
};

export function buildStaticPrimaryProperty(): PublicPropertyCard {
  const staticRooms: PublicRoomSummary[] = rooms.map((r, idx) => ({
    id: r.id,
    propertyId: "static-lescale-vanille",
    propertySlug: "lescale-vanille",
    slug: r.id,
    name: r.name,
    maxGuests: 4,
    maxAdults: 4,
    maxChildren: 3,
    bedConfiguration: r.bedConfig,
    categoryLabel: r.size,
    bedroomCount: 1,
    bathroomCount: 1,
    sizeSqm: null,
    shortDescription: r.description,
    fullDescription: r.description,
    bookingUrlOverride: null,
    verifiedSmoobuApartmentId: null,
    sortOrder: idx + 1,
    heroImage: {
      id: `static-img-${r.id}`,
      url: r.image,
      alt: r.name,
      caption: r.name,
      width: null,
      height: null,
    },
    amenities: r.amenities.map((label, aIdx) => ({
      id: `static-am-${r.id}-${aIdx}`,
      slug: `amenity-${aIdx}`,
      name: label,
      category: "room",
      iconKey: "check",
      scope: "private",
      sortOrder: aIdx + 1,
    })),
  }));

  return {
    id: "static-lescale-vanille",
    slug: "lescale-vanille",
    name: "L'Escale Vanille",
    legalName: propertyDetails.name,
    licenceNumber: "4801DTO-MT",
    isPrimary: true,
    timezone: "Pacific/Tahiti",
    currency: "XPF",
    shortDescription: propertyDetails.tagline,
    fullDescription: propertyDetails.tagline,
    addressLine: propertyDetails.locality,
    city: propertyDetails.city,
    region: propertyDetails.region,
    postalCode: propertyDetails.postalCode,
    countryCode: "PF",
    latitude: siteSeoDefaults.geo.latitude,
    longitude: siteSeoDefaults.geo.longitude,
    googleMapsUrl: propertyDetails.googleMapsDirectionsUrl,
    googleMapsEmbedUrl:
      "https://maps.google.com/maps?q=2+Aroa+Aline,+98702+Faa%27a,+Tahiti,+French+Polynesia&t=&z=15&ie=UTF8&iwloc=&output=embed",
    languages: ["en", "fr"],
    checkInPolicy: propertyDetails.checkIn,
    checkOutPolicy: propertyDetails.checkOut,
    bookingMode: "enquiry_only",
    smoobuBookingUrl: null,
    bookingCtaLabel: "Enquire Now",
    enquiryFallbackEnabled: true,
    heroImage: {
      id: "static-hero",
      url: siteSeoDefaults.ogImage,
      alt: "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
      caption: "Property Exterior & Tropical Setting",
      width: null,
      height: null,
    },
    ogImage: {
      id: "static-og",
      url: siteSeoDefaults.ogImage,
      alt: "L'Escale Vanille self-catering apartments in Fa'a'ā, Tahiti",
      caption: "Property Exterior & Tropical Setting",
      width: null,
      height: null,
    },
    phone: propertyDetails.phone,
    phoneDigits: propertyDetails.phoneDigits,
    whatsAppUrl: propertyDetails.whatsAppUrl,
    rooms: staticRooms,
    amenities: [],
  };
}

export function buildStaticPropertyDetail(): PublicPropertyDetail {
  const card = buildStaticPrimaryProperty();
  return {
    ...card,
    contacts: [
      {
        id: "static-phone",
        contactType: "phone",
        label: "Phone",
        value: propertyDetails.phone,
        isPrimary: true,
      },
      {
        id: "static-wa",
        contactType: "whatsapp",
        label: "WhatsApp",
        value: propertyDetails.whatsAppUrl,
        isPrimary: true,
      },
      {
        id: "static-dir",
        contactType: "directions",
        label: "Google Maps Directions",
        value: propertyDetails.googleMapsDirectionsUrl,
        isPrimary: true,
      },
    ],
    policies: propertyPolicies.map((p, idx) => ({
      id: p.id,
      categoryKey: p.id,
      title: p.title,
      description: p.description,
      iconKey: null,
      sortOrder: idx + 1,
    })),
    gallery: gallery.map((g, idx) => ({
      id: g.id,
      propertyId: card.id,
      propertySlug: card.slug,
      propertyName: card.name,
      roomCategoryId: null,
      categorySlug: g.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      categoryName: g.category,
      src: g.src,
      alt: g.alt,
      caption: g.caption,
      featured: Boolean(g.featured),
      sortOrder: idx + 1,
    })),
    experiences: experiences.map((e, idx) => ({
      id: e.id,
      slug: e.id,
      title: e.title,
      category: e.type ?? null,
      description: e.description,
      distanceLabel: e.distance,
      travelTimeLabel: null,
      directionsUrl: null,
      image: {
        id: `static-exp-${e.id}`,
        url: e.image,
        alt: e.title,
        caption: e.title,
        width: null,
        height: null,
      },
      sortOrder: idx + 1,
    })),
    reviews: reviews.map((r, idx) => ({
      id: `static-rev-${idx}`,
      title: r.name,
      authorName: null,
      sourceLabel: r.location,
      quote: r.text,
      rating: r.rating,
      sortOrder: idx + 1,
    })),
    faqs: [],
    seo: {
      title: siteSeoDefaults.defaultTitle,
      description: siteSeoDefaults.defaultDescription,
      canonicalPath: "/properties/lescale-vanille",
      ogImageUrl: siteSeoDefaults.ogImage,
      ogImageAlt: card.name,
      noindex: false,
    },
  };
}

export function buildStaticGalleryData(): PublicGalleryData {
  return {
    items: gallery.map((g, idx) => ({
      id: g.id,
      propertyId: "static-lescale-vanille",
      propertySlug: "lescale-vanille",
      propertyName: "L'Escale Vanille",
      roomCategoryId: null,
      categorySlug: g.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      categoryName: g.category,
      src: g.src,
      alt: g.alt,
      caption: g.caption,
      featured: Boolean(g.featured),
      sortOrder: idx + 1,
    })),
    properties: [{ slug: "lescale-vanille", name: "L'Escale Vanille" }],
    source: "static_fallback",
  };
}

export function buildStaticExperiencesData(): PublicExperiencesData {
  return {
    experiences: experiences.map((e, idx) => ({
      id: e.id,
      slug: e.id,
      title: e.title,
      category: e.type ?? null,
      description: e.description,
      distanceLabel: e.distance,
      travelTimeLabel: null,
      directionsUrl: null,
      image: {
        id: `static-exp-${e.id}`,
        url: e.image,
        alt: e.title,
        caption: e.title,
        width: null,
        height: null,
      },
      sortOrder: idx + 1,
    })),
    faqs: [],
    primaryProperty: buildStaticPrimaryProperty(),
    source: "static_fallback",
  };
}

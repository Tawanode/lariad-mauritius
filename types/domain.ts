import type { BookingMode, LocaleCode, PublicationStatus, ReservationStatus } from "./database";

export interface PropertyRecord {
  id: string;
  slug: string;
  name: string;
  legalName: string | null;
  licenceNumber: string | null;
  status: PublicationStatus;
  isPrimary: boolean;
  timezone: string;
  currency: string;
  defaultLocale: LocaleCode;
  bookingMode: BookingMode;
  smoobuBookingUrl: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
}

export interface RoomCategoryRecord {
  id: string;
  propertyId: string;
  slug: string;
  name: string;
  status: PublicationStatus;
  maxGuests: number;
  maxAdults: number | null;
  maxChildren: number | null;
  bedConfiguration: string | null;
  sizeSqm: number | null;
}

export interface BookableUnitRecord {
  id: string;
  propertyId: string;
  roomCategoryId: string;
  unitCode: string;
  unitName: string;
  isActive: boolean;
}

export interface ReservationSummary {
  id: string;
  integrationAccountId: string;
  externalReservationId: string;
  propertyId: string | null;
  bookableUnitId: string | null;
  channelName: string | null;
  status: ReservationStatus;
  arrivalDate: string;
  departureDate: string;
  nights: number;
  adults: number | null;
  children: number | null;
  syncedAt: string;
}

/* ============================================================================
 * Phase 2 Public Read Domain Models (strictly non-PII, published-only)
 * ==========================================================================*/

export interface PublicMediaItem {
  id: string;
  url: string;
  alt: string;
  caption: string | null;
  width: number | null;
  height: number | null;
}

export interface PublicContactItem {
  id: string;
  contactType: "phone" | "whatsapp" | "email" | "directions" | "emergency";
  label: string;
  value: string;
  isPrimary: boolean;
}

export interface PublicPolicyItem {
  id: string;
  categoryKey: string;
  title: string;
  description: string;
  iconKey: string | null;
  sortOrder: number;
}

export interface PublicAmenityItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  iconKey: string;
  scope: "private" | "shared" | "on_site" | "service" | "safety";
  sortOrder: number;
}

export interface PublicSeoItem {
  title: string | null;
  description: string | null;
  canonicalPath: string | null;
  ogImageUrl: string | null;
  ogImageAlt: string | null;
  noindex: boolean;
}

export interface PublicRoomSummary {
  id: string;
  propertyId: string;
  propertySlug: string;
  slug: string;
  name: string;
  maxGuests: number;
  maxAdults: number | null;
  maxChildren: number | null;
  bedConfiguration: string | null;
  categoryLabel: string | null;
  bedroomCount: number | null;
  bathroomCount: number | null;
  sizeSqm: number | null;
  shortDescription: string | null;
  fullDescription: string | null;
  bookingUrlOverride: string | null;
  verifiedSmoobuApartmentId: string | null;
  sortOrder: number;
  heroImage: PublicMediaItem | null;
  amenities: PublicAmenityItem[];
}

export interface PublicPropertyCard {
  id: string;
  slug: string;
  name: string;
  legalName: string | null;
  licenceNumber: string | null;
  isPrimary: boolean;
  timezone: string;
  currency: string;
  shortDescription: string | null;
  fullDescription: string | null;
  addressLine: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  countryCode: string;
  latitude: number | null;
  longitude: number | null;
  googleMapsUrl: string | null;
  googleMapsEmbedUrl: string | null;
  languages: string[];
  checkInPolicy: string | null;
  checkOutPolicy: string | null;
  bookingMode: BookingMode;
  smoobuBookingUrl: string | null;
  smoobuEmbedUrl?: string | null;
  bookingCtaLabel: string | null;
  enquiryFallbackEnabled: boolean;
  heroImage: PublicMediaItem | null;
  ogImage: PublicMediaItem | null;
  phone: string | null;
  phoneDigits: string | null;
  whatsAppUrl: string | null;
  rooms: PublicRoomSummary[];
  amenities: PublicAmenityItem[];
}

export interface PublicGalleryItem {
  id: string;
  propertyId: string | null;
  propertySlug: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  categorySlug: string | null;
  categoryName: string;
  src: string;
  alt: string;
  caption: string;
  featured: boolean;
  sortOrder: number;
}

export interface PublicExperienceItem {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  description: string | null;
  distanceLabel: string | null;
  travelTimeLabel: string | null;
  directionsUrl: string | null;
  image: PublicMediaItem | null;
  sortOrder: number;
}

export interface PublicReviewItem {
  id: string;
  title: string | null;
  authorName: string | null;
  sourceLabel: string | null;
  quote: string;
  rating: number | null;
  sortOrder: number;
}

export interface PublicFaqItem {
  id: string;
  pageScope: string;
  question: string;
  answer: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  sortOrder: number;
}

export interface PublicPropertyDetail extends PublicPropertyCard {
  contacts: PublicContactItem[];
  policies: PublicPolicyItem[];
  gallery: PublicGalleryItem[];
  experiences: PublicExperienceItem[];
  reviews: PublicReviewItem[];
  faqs: PublicFaqItem[];
  seo: PublicSeoItem | null;
}

export interface PublicRoomDetail {
  property: PublicPropertyCard;
  room: PublicRoomSummary;
  gallery: PublicMediaItem[];
  siblingRooms: PublicRoomSummary[];
  propertyPolicies: PublicPolicyItem[];
  seo: PublicSeoItem | null;
}

export interface PublicNavigationItem {
  label: string;
  href: string;
}

export interface PublicNavigation {
  header: PublicNavigationItem[];
  footerExplore: PublicNavigationItem[];
  footerLegal: PublicNavigationItem[];
}

export interface BookingComReviewConfig {
  rating: number;
  reviewCount: number;
  listingUrl: string;
  enabled: boolean;
}

export interface PublicBrandSettings {
  brandName: string;
  siteName: string;
  propertyType: string;
  languagesLabel: string;
  tagline: string;
  bookingComReview?: BookingComReviewConfig;
}

export interface PublicGalleryData {
  items: PublicGalleryItem[];
  properties: Array<{ slug: string; name: string }>;
  source: "supabase" | "static_fallback";
}

export interface PublicExperiencesData {
  experiences: PublicExperienceItem[];
  faqs: PublicFaqItem[];
  primaryProperty: PublicPropertyCard | null;
  source: "supabase" | "static_fallback";
}

export interface SitemapRouteEntry {
  path: string;
  lastModified: string | null;
  priority: number;
  changeFrequency: "weekly" | "monthly";
}

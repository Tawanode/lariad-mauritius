import type { PublicationStatus } from "@/types/database";
import type { AdminRole } from "@/types/auth";

export interface AdminAmenityRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  iconKey: string;
  scope: "private" | "shared" | "on_site" | "service" | "safety";
  isArchived: boolean;
  propertyUsageCount: number;
  roomUsageCount: number;
  updatedAt: string;
}

export interface AdminExperienceListItem {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  shortDescription: string | null;
  description: string | null;
  locationLabel: string | null;
  distanceLabel: string | null;
  travelTimeLabel: string | null;
  transportInfo: string | null;
  directionsUrl: string | null;
  mediaAssetId: string | null;
  imageUrl: string | null;
  imageAlt: string;
  isFeatured: boolean;
  sortOrder: number;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
  propertyLinks: Array<{
    propertyId: string;
    propertyName: string;
    distanceOverride: string | null;
    travelTimeOverride: string | null;
  }>;
  updatedAt: string;
}

export interface AdminGalleryCategoryRow {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
  isVisible: boolean;
  isArchived: boolean;
  itemCount: number;
}

export interface AdminGalleryItemRow {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  roomCategoryName: string | null;
  galleryCategoryId: string | null;
  galleryCategoryName: string | null;
  mediaAssetId: string;
  imageUrl: string | null;
  imageAlt: string;
  caption: string | null;
  isFeatured: boolean;
  sortOrder: number;
  status: PublicationStatus;
  updatedAt: string;
}

export interface AdminReviewRow {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  title: string | null;
  authorName: string | null;
  sourceLabel: string | null;
  sourceUrl: string | null;
  reviewDate: string | null;
  quote: string;
  rating: number | null;
  language: "en" | "fr";
  isFeatured: boolean;
  sortOrder: number;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
}

export interface AdminFaqRow {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  pageScope: string;
  category: string | null;
  question: string;
  answer: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  language: "en" | "fr";
  sortOrder: number;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
  updatedAt: string;
}

export interface AdminEnquiryRow {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  roomCategoryName: string | null;
  enquiryType: "accommodation" | "general";
  fullName: string;
  email: string | null;
  phone: string | null;
  checkIn: string | null;
  checkOut: string | null;
  adults: number | null;
  children: number | null;
  message: string | null;
  channel: string;
  status: "new" | "contacted" | "resolved" | "archived";
  internalNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminSeoRow {
  id: string | null;
  entityType: "cms_page" | "property" | "room_category";
  entityId: string;
  entityLabel: string;
  entityPath: string;
  locale: "en" | "fr";
  draftTitle: string | null;
  draftDescription: string | null;
  draftOgTitle: string | null;
  draftOgDescription: string | null;
  publishedTitle: string | null;
  publishedDescription: string | null;
  publishedOgTitle: string | null;
  publishedOgDescription: string | null;
  canonicalPath: string | null;
  ogMediaId: string | null;
  ogImageUrl: string | null;
  noindex: boolean;
  status: PublicationStatus;
  hasUnpublishedChanges: boolean;
}

export interface AdminRedirectRow {
  id: string;
  sourcePath: string;
  destinationPath: string;
  statusCode: 301 | 302 | 307 | 308;
  isActive: boolean;
  updatedAt: string;
}

export interface AdminNavigationRow {
  id: string;
  location: "header" | "footer_explore" | "footer_legal";
  label: string;
  href: string;
  sortOrder: number;
  isVisible: boolean;
  warning?: string | null;
}

export interface AdminSiteSettingsView {
  brandName: string;
  siteName: string;
  propertyType: string;
  languagesLabel: string;
  tagline: string;
  logoMediaId: string | null;
  footerLogoMediaId: string | null;
  faviconMediaId: string | null;
  defaultOgMediaId: string | null;
  globalPhone: string;
  globalWhatsApp: string;
  globalEmail: string;
  primaryAddress: string;
  defaultLocale: "en" | "fr";
  defaultTimezone: string;
  defaultCurrency: string;
  dateFormat: "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD";
  defaultSeoTitle: string;
  defaultSeoDescription: string;
  defaultCtaLabel: string;
  privacyPolicySummary: string;
  hasUnpublishedChanges: boolean;
  systemStatus: {
    supabaseConfigured: boolean;
    secretKeyConfigured: boolean;
    smoobuConfigured: boolean;
    siteUrlConfigured: boolean;
  };
}

export interface AdminUserRow {
  id: string;
  email: string;
  fullName: string | null;
  role: AdminRole;
  isActive: boolean;
  canPublish: boolean;
  lastLoginAt: string | null;
  assignedPropertyIds: string[];
  createdAt: string;
}

export interface AdminActivityRow {
  id: string;
  actorId: string | null;
  actorLabel: string;
  action: string;
  entityType: string;
  entityId: string | null;
  propertyId: string | null;
  propertyName: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

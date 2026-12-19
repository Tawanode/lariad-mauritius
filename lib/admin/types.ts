import type { BookingMode, PublicationStatus } from "@/types/database";
import type { PropertyDraftInput, RoomDraftInput } from "./validation";

export interface AdminMediaAssetItem {
  id: string;
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  roomCategoryName: string | null;
  sourceType: "supabase_storage" | "local_static";
  visibility: "private_draft" | "public_published" | "admin_export";
  storageBucket: string | null;
  storagePath: string;
  previewUrl: string | null;
  publicUrl: string | null;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string;
  caption: string | null;
  focalPoint: { x: number; y: number } | null;
  createdAt: string;
  updatedAt: string;
  usageCount?: number;
}

export interface MediaUsageEntry {
  entityType: string;
  entityId: string;
  label: string;
  fieldName: string;
  isPublished: boolean;
}

export interface AdminCatalogAmenity {
  id: string;
  slug: string;
  name: string;
  category: string;
  iconKey: string;
  scope: "private" | "shared" | "on_site" | "service" | "safety";
}

export interface AdminCatalogExperience {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  distanceLabel: string | null;
  status: PublicationStatus;
}

export interface AdminGalleryCategory {
  id: string;
  slug: string;
  name: string;
  sortOrder: number;
}

export interface AdminPropertyListItem {
  id: string;
  slug: string;
  name: string;
  island: string | null;
  city: string | null;
  region: string | null;
  status: PublicationStatus;
  isPrimary: boolean;
  bookingMode: BookingMode;
  roomCount: number;
  unitCount: number;
  coverUrl: string | null;
  coverAlt: string;
  hasUnpublishedChanges: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminRoomListItem {
  id: string;
  propertyId: string;
  propertyName: string;
  propertySlug: string;
  slug: string;
  name: string;
  categoryLabel: string | null;
  status: PublicationStatus;
  maxGuests: number;
  bedConfiguration: string | null;
  unitCount: number;
  coverUrl: string | null;
  coverAlt: string;
  hasUnpublishedChanges: boolean;
  sortOrder: number;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminBookableUnitListItem {
  id: string;
  propertyId: string;
  propertyName: string;
  roomCategoryId: string;
  roomCategoryName: string;
  unitCode: string;
  unitName: string;
  internalNotes: string | null;
  isActive: boolean;
  archivedAt: string | null;
  externalMappingStatus: "unmapped" | "mapped";
  updatedAt: string;
}

export interface AdminActivityLogItem {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  propertyId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminDashboardData {
  accessiblePropertiesCount: number;
  publishedPropertiesCount: number;
  draftPropertiesCount: number;
  archivedPropertiesCount: number;
  roomCategoriesCount: number;
  bookableUnitsCount: number;
  mediaAssetsCount: number;
  recentProperties: AdminPropertyListItem[];
  recentRooms: AdminRoomListItem[];
  recentActivity: AdminActivityLogItem[];
  supabaseReady: boolean;
  smoobuReady: boolean;
}

export interface AdminPropertyEditorData {
  id: string;
  status: PublicationStatus;
  isPrimary: boolean;
  bookingMode: BookingMode;
  smoobuBookingUrl: string | null;
  hasSmoobuAccount: boolean;
  publishedAt: string | null;
  archivedAt: string | null;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
  revisionVersion: number;
  liveSlug: string;
  draft: PropertyDraftInput;
  rooms: AdminRoomListItem[];
  mediaLibrary: AdminMediaAssetItem[];
  amenities: AdminCatalogAmenity[];
  experiences: AdminCatalogExperience[];
  galleryCategories: AdminGalleryCategory[];
  unitCount: number;
}

export interface AdminRoomEditorData {
  id: string;
  propertyId: string;
  propertyName: string;
  propertySlug: string;
  propertyStatus: PublicationStatus;
  status: PublicationStatus;
  publishedAt: string | null;
  archivedAt: string | null;
  updatedAt: string;
  hasUnpublishedChanges: boolean;
  revisionVersion: number;
  liveSlug: string;
  draft: RoomDraftInput;
  units: AdminBookableUnitListItem[];
  mediaLibrary: AdminMediaAssetItem[];
  amenities: AdminCatalogAmenity[];
  galleryCategories: AdminGalleryCategory[];
}

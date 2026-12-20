import type {
  BookingComConnectionStatus,
  SmoobuConnectionStatus,
} from "@/lib/integrations/smoobu/types";
import type { BookingMode } from "@/types/database";

export interface AdminIntegrationAccountSummary {
  id: string;
  provider: "smoobu";
  label: string;
  externalAccountId: string | null;
  accountDisplayName: string | null;
  isEnabled: boolean;
  connectionStatus: SmoobuConnectionStatus;
  lastVerifiedAt: string | null;
  lastFailedAt: string | null;
  lastDiscoveryAt: string | null;
  lastError: string | null;
  bookingComStatus: BookingComConnectionStatus;
  bookingComNotes: string | null;
}

export interface AdminDiscoveredAccommodation {
  id: string;
  integrationAccountId: string;
  externalAccommodationId: string;
  name: string;
  maxOccupancy: number | null;
  currency: string | null;
  timezone: string | null;
  roomType: string | null;
  isAvailableExternally: boolean;
  lastSeenAt: string;
}

export interface AdminAccommodationMapping {
  id: string;
  integrationAccountId: string;
  externalAccommodationId: string;
  externalAccommodationName: string | null;
  propertyId: string;
  propertyName: string;
  propertyStatus: string;
  bookableUnitId: string;
  unitCode: string;
  unitName: string;
  unitIsActive: boolean;
  roomCategoryId: string;
  roomCategoryName: string;
  isActive: boolean;
  disabledAt: string | null;
  notes: string | null;
  updatedAt: string;
}

export interface AdminRoomBookingLinkConfig {
  roomCategoryId: string;
  name: string;
  slug: string;
  bookingUrlOverride: string | null;
  mappedExternalId: string | null;
  autoBookingUrl: string | null;
}

export interface AdminPropertyBookingConfig {
  id: string;
  name: string;
  slug: string;
  status: string;
  bookingMode: BookingMode;
  smoobuBookingUrl: string | null;
  smoobuEmbedUrl: string | null;
  bookingCtaLabel: string | null;
  enquiryFallbackEnabled: boolean;
  bookingVerifiedAt: string | null;
  mappedUnitCount: number;
  activeUnitCount: number;
  roomLinks: AdminRoomBookingLinkConfig[];
}

export interface AdminIntegrationsDashboardData {
  credentialsConfigured: boolean;
  webhookSecretConfigured: boolean;
  cronSecretConfigured: boolean;
  account: AdminIntegrationAccountSummary | null;
  discovered: AdminDiscoveredAccommodation[];
  mappings: AdminAccommodationMapping[];
  properties: Array<{ id: string; name: string; status: string }>;
  rooms: Array<{ id: string; propertyId: string; name: string }>;
  units: Array<{
    id: string;
    propertyId: string;
    roomCategoryId: string;
    unitCode: string;
    unitName: string;
    isActive: boolean;
  }>;
  bookingConfigs: AdminPropertyBookingConfig[];
  stats: {
    discoveredCount: number;
    mappedActiveCount: number;
    unmappedExternalCount: number;
    unmappedLocalUnitCount: number;
  };
}

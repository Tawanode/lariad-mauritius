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

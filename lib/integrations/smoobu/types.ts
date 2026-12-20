export type SmoobuConnectionStatus =
  | "not_configured"
  | "configured_unverified"
  | "connected_verified"
  | "auth_failed"
  | "permission_denied"
  | "temporarily_unavailable"
  | "disabled";

export type BookingComConnectionStatus =
  | "confirmed"
  | "client_reported_unverified"
  | "not_established"
  | "unavailable";

export interface SmoobuAccountProfile {
  externalAccountId: string;
  displayName: string;
  email: string | null;
  isRealCustomer: boolean | null;
}

export interface DiscoveredSmoobuAccommodation {
  externalAccommodationId: string;
  name: string;
  maxOccupancy: number | null;
  currency: string | null;
  timezone: string | null;
  roomType: string | null;
  rawSummary: Record<string, unknown>;
}

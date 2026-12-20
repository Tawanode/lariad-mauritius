import type { z } from "zod";
import type {
  smoobuApartmentItemSchema,
  smoobuMeResponseSchema,
} from "./schemas";
import type {
  DiscoveredSmoobuAccommodation,
  SmoobuAccountProfile,
} from "./types";

type RawMe = z.infer<typeof smoobuMeResponseSchema>;
type RawApt = z.infer<typeof smoobuApartmentItemSchema>;

export function normalizeSmoobuAccount(raw: RawMe): SmoobuAccountProfile {
  const fullName = [raw.firstName, raw.lastName]
    .filter((p): p is string => Boolean(p && p.trim()))
    .join(" ")
    .trim();

  return {
    externalAccountId: String(raw.id),
    displayName: fullName || raw.email || `Smoobu Account ${raw.id}`,
    email: raw.email ?? null,
    isRealCustomer: raw.isRealCustomer ?? null,
  };
}

export function normalizeSmoobuAccommodation(
  raw: RawApt
): DiscoveredSmoobuAccommodation {
  const roomType =
    typeof raw.type === "string"
      ? raw.type
      : raw.type && typeof raw.type === "object" && typeof raw.type.name === "string"
        ? raw.type.name
        : null;

  return {
    externalAccommodationId: String(raw.id),
    name: raw.name.trim(),
    maxOccupancy: raw.rooms?.maxOccupancy ?? null,
    currency: raw.currency ?? null,
    timezone: raw.timeZone ?? raw.timezone ?? null,
    roomType,
    rawSummary: {
      bedrooms: raw.rooms?.bedrooms ?? null,
      bathrooms: raw.rooms?.bathrooms ?? null,
      roomType,
    },
  };
}

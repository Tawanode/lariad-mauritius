import type { PropertyDraftInput, RoomDraftInput } from "./validation.ts";

export interface PublishCheckItem {
  key: string;
  label: string;
  passed: boolean;
  blocking: boolean;
  detail?: string;
}

export function validatePropertyForPublish(
  draft: PropertyDraftInput
): PublishCheckItem[] {
  const hasPublicContact = draft.contacts.some(
    (c) => c.isPublic && c.value.trim().length > 0
  );
  const hasLocation = Boolean(draft.addressLine || draft.city || draft.island);

  return [
    {
      key: "name",
      label: "Property name",
      passed: draft.name.trim().length >= 2,
      blocking: true,
    },
    {
      key: "slug",
      label: "Valid URL slug",
      passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug),
      blocking: true,
      detail: `/properties/${draft.slug}`,
    },
    {
      key: "description",
      label: "Short description",
      passed: Boolean(draft.shortDescription && draft.shortDescription.trim().length >= 10),
      blocking: false,
      detail: "Recommended for cards and search snippets.",
    },
    {
      key: "location",
      label: "Location details",
      passed: hasLocation,
      blocking: false,
      detail: "Address, city, or island helps guests locate the property.",
    },
    {
      key: "contact",
      label: "Public enquiry contact",
      passed: hasPublicContact,
      blocking: false,
      detail: "Phone, WhatsApp, or email enables direct guest enquiries.",
    },
    {
      key: "hero",
      label: "Cover / hero photograph",
      passed: Boolean(draft.heroMediaId),
      blocking: false,
      detail: "Draft images will be promoted to public storage when published.",
    },
    {
      key: "seo",
      label: "SEO title & description",
      passed: Boolean(draft.seo.title && draft.seo.description),
      blocking: false,
    },
  ];
}

export function validateRoomForPublish(draft: RoomDraftInput): PublishCheckItem[] {
  return [
    {
      key: "name",
      label: "Accommodation name",
      passed: draft.name.trim().length >= 2,
      blocking: true,
    },
    {
      key: "slug",
      label: "Valid URL slug",
      passed: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug),
      blocking: true,
    },
    {
      key: "capacity",
      label: "Guest capacity configured",
      passed: draft.maxGuests >= 1,
      blocking: true,
      detail: `Max ${draft.maxGuests} ${draft.maxGuests === 1 ? "guest" : "guests"}`,
    },
    {
      key: "description",
      label: "Short description",
      passed: Boolean(draft.shortDescription && draft.shortDescription.trim().length >= 10),
      blocking: false,
    },
    {
      key: "hero",
      label: "Featured photograph",
      passed: Boolean(draft.heroMediaId),
      blocking: false,
      detail: "Draft images will be promoted to public storage when published.",
    },
    {
      key: "amenities",
      label: "Room amenities assigned",
      passed: draft.amenityIds.length > 0,
      blocking: false,
    },
  ];
}

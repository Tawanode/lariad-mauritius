export type EnquiryType = "accommodation" | "general";

export type RoomOptionId = string;

export interface RoomOption {
  id: RoomOptionId;
  name: string;
  label: string;
  maxGuests: number;
}

export interface PropertyEnquiryOption {
  slug: string;
  name: string;
  phone: string;
  phoneDigits: string;
  rooms: RoomOption[];
}

export interface ContactEnquiryInput {
  enquiryType: EnquiryType;
  fullName: string;
  email: string;
  phone: string;
  roomId: RoomOptionId;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  message: string;
}

export type ContactEnquiryErrorField =
  | "fullName"
  | "email"
  | "phone"
  | "roomId"
  | "checkIn"
  | "checkOut"
  | "guests"
  | "message";

export type ContactEnquiryErrors = Partial<
  Record<ContactEnquiryErrorField, string>
>;

export const DEFAULT_WHATSAPP_DIGITS = "68989735576";

export const ROOM_OPTIONS: RoomOption[] = [
  {
    id: "studio-apartment",
    name: "Self-Catering Studio Apartment",
    label: "Self-Catering Studio Apartment (up to 2 guests)",
    maxGuests: 2,
  },
  {
    id: "one-bedroom-apartment",
    name: "One-Bedroom Holiday Apartment",
    label: "One-Bedroom Holiday Apartment (up to 4 guests)",
    maxGuests: 4,
  },
  {
    id: "help-me-choose",
    name: "Help Me Choose",
    label: "Help Me Choose (not sure yet)",
    maxGuests: 4,
  },
];

export function buildRoomOptionsFromData(
  roomItems: ReadonlyArray<{ id: string; name: string; capacity: string }>
): RoomOption[] {
  const studio = roomItems.find((room) => room.id === "studio-apartment");
  const oneBedroom = roomItems.find(
    (room) => room.id === "one-bedroom-apartment"
  );

  return [
    {
      id: "studio-apartment",
      name: studio?.name ?? "Self-Catering Studio Apartment",
      label: studio
        ? `${studio.name} (${studio.capacity.replace(/^Sleeps\s+/i, "up to ").toLowerCase()})`
        : "Self-Catering Studio Apartment (up to 2 guests)",
      maxGuests: 2,
    },
    {
      id: "one-bedroom-apartment",
      name: oneBedroom?.name ?? "One-Bedroom Holiday Apartment",
      label: oneBedroom
        ? `${oneBedroom.name} (${oneBedroom.capacity.replace(/^Sleeps\s+up\s+to\s+/i, "up to ").toLowerCase()})`
        : "One-Bedroom Holiday Apartment (up to 4 guests)",
      maxGuests: 4,
    },
    {
      id: "help-me-choose",
      name: "Help Me Choose",
      label: "Help Me Choose (not sure yet)",
      maxGuests: 4,
    },
  ];
}

export function buildRoomOptionsForProperty(
  roomItems: ReadonlyArray<{ slug: string; name: string; maxGuests: number }>
): RoomOption[] {
  const maxAcrossProperty = roomItems.reduce(
    (max, room) => (room.maxGuests > max ? room.maxGuests : max),
    4
  );

  const options: RoomOption[] = roomItems.map((room) => ({
    id: room.slug,
    name: room.name,
    label: `${room.name} (up to ${room.maxGuests} ${room.maxGuests === 1 ? "guest" : "guests"})`,
    maxGuests: room.maxGuests,
  }));

  options.push({
    id: "help-me-choose",
    name: "Help Me Choose",
    label: "Help Me Choose (not sure yet)",
    maxGuests: maxAcrossProperty,
  });

  return options;
}

/**
 * Strictly validates `?property=` and `?room=` query parameters against published
 * properties. Rejects cross-property room mismatches cleanly without leaking drafts.
 */
export function resolvePropertyAndRoomSelection(
  properties: ReadonlyArray<PropertyEnquiryOption>,
  propertyParam: string | null | undefined,
  roomParam: string | null | undefined
): {
  propertySlug: string;
  roomId: RoomOptionId;
  roomMismatchRejected: boolean;
} {
  const defaultProperty = properties[0];
  if (!defaultProperty) {
    return {
      propertySlug: "lescale-vanille",
      roomId: resolveInitialRoomId(roomParam ?? null),
      roomMismatchRejected: false,
    };
  }

  const normalizedProp = propertyParam?.trim().toLowerCase() ?? "";
  const matchedProperty = normalizedProp
    ? properties.find((p) => p.slug.toLowerCase() === normalizedProp) ?? defaultProperty
    : defaultProperty;

  const normalizedRoom = roomParam?.trim().toLowerCase() ?? "";
  if (!normalizedRoom) {
    return {
      propertySlug: matchedProperty.slug,
      roomId: "help-me-choose",
      roomMismatchRejected: false,
    };
  }

  const exactRoom = matchedProperty.rooms.find(
    (r) => r.id.toLowerCase() === normalizedRoom
  );
  if (exactRoom) {
    return {
      propertySlug: matchedProperty.slug,
      roomId: exactRoom.id,
      roomMismatchRejected: false,
    };
  }

  // Only allow fuzzy fallback when the room is not explicitly claimed by another property
  const claimedByOther = properties.some(
    (p) =>
      p.slug !== matchedProperty.slug &&
      p.rooms.some((r) => r.id.toLowerCase() === normalizedRoom)
  );
  if (claimedByOther) {
    return {
      propertySlug: matchedProperty.slug,
      roomId: "help-me-choose",
      roomMismatchRejected: true,
    };
  }

  const partialRoom = matchedProperty.rooms.find(
    (r) => r.id !== "help-me-choose" && r.id.toLowerCase().includes(normalizedRoom)
  );
  return {
    propertySlug: matchedProperty.slug,
    roomId: partialRoom ? partialRoom.id : "help-me-choose",
    roomMismatchRejected: !partialRoom && normalizedRoom !== "help-me-choose",
  };
}

export function resolveInitialRoomId(roomParam: string | null): RoomOptionId {
  if (!roomParam) {
    return "help-me-choose";
  }

  const normalized = roomParam.trim().toLowerCase();
  if (
    normalized === "studio-apartment" ||
    normalized.includes("studio")
  ) {
    return "studio-apartment";
  }
  if (
    normalized === "one-bedroom-apartment" ||
    normalized.includes("one-bedroom") ||
    normalized.includes("bedroom")
  ) {
    return "one-bedroom-apartment";
  }

  return "help-me-choose";
}

export function getRoomOption(
  roomId: RoomOptionId,
  options: ReadonlyArray<RoomOption> = ROOM_OPTIONS
): RoomOption {
  return (
    options.find((option) => option.id === roomId) ??
    options[options.length - 1] ??
    ROOM_OPTIONS[2]
  );
}

export function getRoomMaxGuests(
  roomId: RoomOptionId,
  options: ReadonlyArray<RoomOption> = ROOM_OPTIONS
): number {
  return getRoomOption(roomId, options).maxGuests;
}

export function getTahitiTodayIso(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Pacific/Tahiti",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS_PATTERN = /^[+\d\s().-]{6,25}$/;

export function validateContactEnquiry(
  input: ContactEnquiryInput,
  todayIso: string = getTahitiTodayIso(),
  options: ReadonlyArray<RoomOption> = ROOM_OPTIONS
): { valid: boolean; errors: ContactEnquiryErrors } {
  const errors: ContactEnquiryErrors = {};

  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const message = input.message.trim();

  if (!fullName) {
    errors.fullName = "Please enter your full name.";
  }

  if (email && !EMAIL_PATTERN.test(email)) {
    errors.email = "Please enter a valid email address or leave this field blank.";
  }

  if (phone) {
    const digitCount = phone.replace(/\D/g, "").length;
    if (!PHONE_CHARS_PATTERN.test(phone) || digitCount < 6) {
      errors.phone =
        "Please enter a valid international phone number or leave this field blank.";
    }
  }

  if (input.enquiryType === "general") {
    if (!message) {
      errors.message = "Please enter your question or message.";
    }
    return { valid: Object.keys(errors).length === 0, errors };
  }

  // Accommodation enquiry validation
  const checkIn = input.checkIn.trim();
  const checkOut = input.checkOut.trim();

  if ((checkIn && !checkOut) || (!checkIn && checkOut)) {
    if (!checkIn) {
      errors.checkIn =
        "Please select a check-in date, or leave both dates blank if flexible.";
    }
    if (!checkOut) {
      errors.checkOut =
        "Please select a check-out date, or leave both dates blank if flexible.";
    }
  } else if (checkIn && checkOut) {
    if (!isValidIsoDate(checkIn)) {
      errors.checkIn = "Please enter a valid check-in date.";
    } else if (checkIn < todayIso) {
      errors.checkIn =
        "Check-in date cannot be in the past (Tahiti local date).";
    }

    if (!isValidIsoDate(checkOut)) {
      errors.checkOut = "Please enter a valid check-out date.";
    } else if (isValidIsoDate(checkIn) && checkOut <= checkIn) {
      errors.checkOut =
        "Check-out date must be at least one night after check-in.";
    }
  }

  const adults = Number(input.adults);
  const children = Number(input.children);
  const validCounts =
    Number.isInteger(adults) &&
    Number.isInteger(children) &&
    adults >= 1 &&
    children >= 0;

  if (!validCounts) {
    errors.guests = "Please select at least 1 adult and a valid number of children.";
  } else {
    const selectedRoom = getRoomOption(input.roomId, options);
    const totalGuests = adults + children;

    if (totalGuests > selectedRoom.maxGuests) {
      if (selectedRoom.id === "studio-apartment") {
        errors.guests = `The ${selectedRoom.name} accommodates up to ${selectedRoom.maxGuests} guests (you selected ${totalGuests}). Please adjust your guest count or choose the One-Bedroom Holiday Apartment.`;
      } else {
        errors.guests = `The maximum occupancy is ${selectedRoom.maxGuests} guests (you selected ${totalGuests}). Please adjust your guest count or contact us directly for assistance.`;
      }
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function buildWhatsAppEnquiry(
  input: ContactEnquiryInput,
  phoneDigits: string = DEFAULT_WHATSAPP_DIGITS,
  options: ReadonlyArray<RoomOption> = ROOM_OPTIONS,
  propertyName: string = "L'Escale Vanille"
): { message: string; url: string } {
  const cleanDigits =
    phoneDigits.replace(/\D/g, "") || DEFAULT_WHATSAPP_DIGITS;
  const safePropertyName = propertyName.trim() || "L'Escale Vanille";

  const fullName = input.fullName.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();
  const message = input.message.trim();

  const lines: string[] = [];

  if (input.enquiryType === "general") {
    lines.push(`Hello, I have a general enquiry for ${safePropertyName}.`);
    lines.push("");
    lines.push(`Name: ${fullName}`);
    if (email) {
      lines.push(`Email: ${email}`);
    }
    if (phone) {
      lines.push(`Phone: ${phone}`);
    }
    if (message) {
      lines.push(`Message: ${message}`);
    }
  } else {
    const selectedRoom = getRoomOption(input.roomId, options);
    const roomLabel =
      selectedRoom.id === "help-me-choose"
        ? "Not sure yet — please help me choose"
        : selectedRoom.name;

    const checkIn = input.checkIn.trim();
    const checkOut = input.checkOut.trim();
    const hasValidDates =
      isValidIsoDate(checkIn) && isValidIsoDate(checkOut) && checkOut > checkIn;

    lines.push(
      `Hello, I would like to enquire about staying at ${safePropertyName}.`
    );
    lines.push("");
    lines.push(`Name: ${fullName}`);
    if (email) {
      lines.push(`Email: ${email}`);
    }
    if (phone) {
      lines.push(`Phone: ${phone}`);
    }
    lines.push(`Preferred accommodation: ${roomLabel}`);
    if (hasValidDates) {
      lines.push(`Check-in: ${checkIn}`);
      lines.push(`Check-out: ${checkOut}`);
    } else {
      lines.push("Dates: Flexible");
    }
    lines.push(`Adults: ${input.adults}`);
    lines.push(`Children: ${input.children}`);
    if (message) {
      lines.push(`Additional requests: ${message}`);
    }
  }

  const formattedMessage = lines.join("\n");
  const encodedMessage = encodeURIComponent(formattedMessage);
  const url = `https://wa.me/${cleanDigits}?text=${encodedMessage}`;

  return {
    message: formattedMessage,
    url,
  };
}

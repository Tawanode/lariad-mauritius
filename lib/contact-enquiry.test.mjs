import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildWhatsAppEnquiry,
  getRoomMaxGuests,
  getTahitiTodayIso,
  resolveInitialRoomId,
  validateContactEnquiry,
} from "./contact-enquiry.ts";

const FIXED_TODAY = "2026-12-19";

function baseAccommodation(overrides = {}) {
  return {
    enquiryType: "accommodation",
    fullName: "Claire Moreau",
    email: "",
    phone: "",
    roomId: "studio-apartment",
    checkIn: "2026-12-22",
    checkOut: "2026-12-25",
    adults: 2,
    children: 0,
    message: "",
    ...overrides,
  };
}

function baseGeneral(overrides = {}) {
  return {
    enquiryType: "general",
    fullName: "Claire Moreau",
    email: "",
    phone: "",
    roomId: "studio-apartment",
    checkIn: "",
    checkOut: "",
    adults: 2,
    children: 0,
    message: "Do you offer parking for a rental car?",
    ...overrides,
  };
}

describe("Contact Enquiry Validation & WhatsApp Builder", () => {
  it("1. validates and formats a valid general enquiry", () => {
    const input = baseGeneral({
      email: "claire@example.com",
      phone: "+33 6 12 34 56 78",
    });
    const result = validateContactEnquiry(input, FIXED_TODAY);
    assert.equal(result.valid, true);
    assert.deepEqual(result.errors, {});

    const built = buildWhatsAppEnquiry(input, "68989735576");
    assert.match(built.url, /^https:\/\/wa\.me\/68989735576\?text=/);
    assert.ok(built.message.includes("Hello, I have a general enquiry for L'Escale Vanille."));
    assert.ok(built.message.includes("Name: Claire Moreau"));
    assert.ok(built.message.includes("Email: claire@example.com"));
    assert.ok(built.message.includes("Phone: +33 6 12 34 56 78"));
    assert.ok(built.message.includes("Message: Do you offer parking for a rental car?"));
    assert.ok(!built.message.includes("Check-in:"));
    assert.ok(!built.message.includes("Adults:"));
  });

  it("2. validates and formats a valid accommodation enquiry with dates and guests", () => {
    const input = baseAccommodation({
      roomId: "one-bedroom-apartment",
      adults: 2,
      children: 1,
      message: "Late evening arrival around 9 PM.",
    });
    const result = validateContactEnquiry(input, FIXED_TODAY);
    assert.equal(result.valid, true);

    const built = buildWhatsAppEnquiry(input, "68989735576");
    assert.ok(built.message.includes("Preferred accommodation: One-Bedroom Holiday Apartment"));
    assert.ok(built.message.includes("Check-in: 2026-12-22"));
    assert.ok(built.message.includes("Check-out: 2026-12-25"));
    assert.ok(built.message.includes("Adults: 2"));
    assert.ok(built.message.includes("Children: 1"));
    assert.ok(built.message.includes("Additional requests: Late evening arrival around 9 PM."));
  });

  it("3. ignores hidden accommodation dates and occupancy errors when switched to general enquiry", () => {
    const input = baseGeneral({
      roomId: "studio-apartment",
      checkIn: "2020-01-01",
      checkOut: "2019-12-31",
      adults: 4,
      children: 2,
      message: "Asking about bicycle parking.",
    });
    const result = validateContactEnquiry(input, FIXED_TODAY);
    assert.equal(result.valid, true);
    assert.equal(result.errors.checkIn, undefined);
    assert.equal(result.errors.checkOut, undefined);
    assert.equal(result.errors.guests, undefined);
  });

  it("4. rejects missing required fields", () => {
    const accResult = validateContactEnquiry(
      baseAccommodation({ fullName: "   " }),
      FIXED_TODAY
    );
    assert.equal(accResult.valid, false);
    assert.ok(accResult.errors.fullName);

    const genResult = validateContactEnquiry(
      baseGeneral({ fullName: "", message: "   " }),
      FIXED_TODAY
    );
    assert.equal(genResult.valid, false);
    assert.ok(genResult.errors.fullName);
    assert.ok(genResult.errors.message);
  });

  it("5. accepts blank optional email and rejects invalid email when provided", () => {
    assert.equal(
      validateContactEnquiry(baseAccommodation({ email: "" }), FIXED_TODAY).valid,
      true
    );
    const invalid = validateContactEnquiry(
      baseAccommodation({ email: "not-an-email" }),
      FIXED_TODAY
    );
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.email);
  });

  it("6. rejects check-out before check-in and incomplete single date", () => {
    const reversed = validateContactEnquiry(
      baseAccommodation({ checkIn: "2026-12-26", checkOut: "2026-12-24" }),
      FIXED_TODAY
    );
    assert.equal(reversed.valid, false);
    assert.ok(reversed.errors.checkOut);

    const onlyIn = validateContactEnquiry(
      baseAccommodation({ checkIn: "2026-12-24", checkOut: "" }),
      FIXED_TODAY
    );
    assert.equal(onlyIn.valid, false);
    assert.ok(onlyIn.errors.checkOut);

    const onlyOut = validateContactEnquiry(
      baseAccommodation({ checkIn: "", checkOut: "2026-12-24" }),
      FIXED_TODAY
    );
    assert.equal(onlyOut.valid, false);
    assert.ok(onlyOut.errors.checkIn);
  });

  it("7. rejects past check-in dates relative to Tahiti local date", () => {
    const past = validateContactEnquiry(
      baseAccommodation({ checkIn: "2026-12-18", checkOut: "2026-12-20" }),
      FIXED_TODAY
    );
    assert.equal(past.valid, false);
    assert.match(past.errors.checkIn ?? "", /past/i);

    const tahitiToday = getTahitiTodayIso(new Date("2026-12-19T03:00:00Z"));
    assert.equal(tahitiToday, "2026-12-18");
  });

  it("8. rejects same-day check-in and check-out", () => {
    const sameDay = validateContactEnquiry(
      baseAccommodation({ checkIn: "2026-12-22", checkOut: "2026-12-22" }),
      FIXED_TODAY
    );
    assert.equal(sameDay.valid, false);
    assert.ok(sameDay.errors.checkOut);
  });

  it("9. detects incompatible guest count when room changes to studio without mutating input", () => {
    const input = baseAccommodation({
      roomId: "studio-apartment",
      adults: 3,
      children: 0,
    });
    const result = validateContactEnquiry(input, FIXED_TODAY);
    assert.equal(result.valid, false);
    assert.match(result.errors.guests ?? "", /up to 2 guests/i);
    assert.equal(input.adults, 3);
  });

  it("10. enforces combined adult + child occupancy", () => {
    const studioCombined = validateContactEnquiry(
      baseAccommodation({
        roomId: "studio-apartment",
        adults: 2,
        children: 1,
      }),
      FIXED_TODAY
    );
    assert.equal(studioCombined.valid, false);
    assert.ok(studioCombined.errors.guests);

    const oneBedCombined = validateContactEnquiry(
      baseAccommodation({
        roomId: "one-bedroom-apartment",
        adults: 2,
        children: 2,
      }),
      FIXED_TODAY
    );
    assert.equal(oneBedCombined.valid, true);
  });

  it("11. enforces studio maximum occupancy of 2", () => {
    assert.equal(getRoomMaxGuests("studio-apartment"), 2);
    assert.equal(
      validateContactEnquiry(
        baseAccommodation({ roomId: "studio-apartment", adults: 1, children: 1 }),
        FIXED_TODAY
      ).valid,
      true
    );
    assert.equal(
      validateContactEnquiry(
        baseAccommodation({ roomId: "studio-apartment", adults: 2, children: 1 }),
        FIXED_TODAY
      ).valid,
      false
    );
  });

  it("12. enforces one-bedroom maximum occupancy of 4", () => {
    assert.equal(getRoomMaxGuests("one-bedroom-apartment"), 4);
    assert.equal(
      validateContactEnquiry(
        baseAccommodation({
          roomId: "one-bedroom-apartment",
          adults: 4,
          children: 0,
        }),
        FIXED_TODAY
      ).valid,
      true
    );
    assert.equal(
      validateContactEnquiry(
        baseAccommodation({
          roomId: "one-bedroom-apartment",
          adults: 3,
          children: 2,
        }),
        FIXED_TODAY
      ).valid,
      false
    );
  });

  it("13. supports neutral help-me-choose option up to 4 guests", () => {
    const ok = baseAccommodation({
      roomId: "help-me-choose",
      adults: 2,
      children: 2,
    });
    assert.equal(validateContactEnquiry(ok, FIXED_TODAY).valid, true);
    const built = buildWhatsAppEnquiry(ok, "68989735576");
    assert.ok(
      built.message.includes(
        "Preferred accommodation: Not sure yet — please help me choose"
      )
    );

    const over = baseAccommodation({
      roomId: "help-me-choose",
      adults: 4,
      children: 1,
    });
    assert.equal(validateContactEnquiry(over, FIXED_TODAY).valid, false);
  });

  it("14. omits empty optional labels from WhatsApp message", () => {
    const built = buildWhatsAppEnquiry(
      baseAccommodation({ email: "", phone: "", message: "" }),
      "68989735576"
    );
    assert.ok(!built.message.includes("Email:"));
    assert.ok(!built.message.includes("Phone:"));
    assert.ok(!built.message.includes("Additional requests:"));
    assert.ok(!built.message.includes("undefined"));
  });

  it("15. preserves and encodes long special requests", () => {
    const longText = "We are arriving on an international flight. ".repeat(20).trim();
    const built = buildWhatsAppEnquiry(
      baseAccommodation({ message: longText }),
      "68989735576"
    );
    const decoded = decodeURIComponent(built.url.split("?text=")[1]);
    assert.ok(decoded.includes(longText));
  });

  it("16. round-trips French accented and Polynesian characters accurately", () => {
    const input = baseAccommodation({
      fullName: "Élodie Teva'a",
      message: "Bonjour, nous arrivons à Fa'a'ā (Aéroport) — merci d'avance, s'il vous plaît!",
    });
    const built = buildWhatsAppEnquiry(input, "68989735576");
    const decoded = decodeURIComponent(built.url.split("?text=")[1]);
    assert.ok(decoded.includes("Name: Élodie Teva'a"));
    assert.ok(decoded.includes("Fa'a'ā (Aéroport)"));
    assert.ok(decoded.includes("s'il vous plaît!"));
  });

  it("17. encodes special URL characters and line breaks safely", () => {
    const input = baseGeneral({
      message: "Line 1 & 2? #check +100% done\nLine 3",
    });
    const built = buildWhatsAppEnquiry(input, "68989735576");
    const queryValue = built.url.split("?text=")[1];
    assert.ok(!queryValue.includes("&"));
    assert.ok(!queryValue.includes("#"));
    assert.ok(!queryValue.includes("\n"));
    assert.ok(decodeURIComponent(queryValue).includes("Line 1 & 2? #check +100% done\nLine 3"));
  });

  it("18. sanitizes WhatsApp destination to digits without + or spaces", () => {
    const built = buildWhatsAppEnquiry(baseGeneral(), "+689 89 73 55 76");
    assert.ok(built.url.startsWith("https://wa.me/68989735576?text="));
  });

  it("19. uses Flexible dates when both date fields are omitted", () => {
    const input = baseAccommodation({ checkIn: "", checkOut: "" });
    assert.equal(validateContactEnquiry(input, FIXED_TODAY).valid, true);
    const built = buildWhatsAppEnquiry(input, "68989735576");
    assert.ok(built.message.includes("Dates: Flexible"));
    assert.ok(!built.message.includes("Check-in:"));
  });

  it("20. resolves ?room= query parameters accurately", () => {
    assert.equal(resolveInitialRoomId("studio-apartment"), "studio-apartment");
    assert.equal(resolveInitialRoomId("one-bedroom-apartment"), "one-bedroom-apartment");
    assert.equal(resolveInitialRoomId("unknown-room"), "help-me-choose");
    assert.equal(resolveInitialRoomId(null), "help-me-choose");
  });

  it("21. validates optional international phone format", () => {
    assert.equal(
      validateContactEnquiry(
        baseGeneral({ phone: "+689 89 73 55 76" }),
        FIXED_TODAY
      ).valid,
      true
    );
    assert.equal(
      validateContactEnquiry(baseGeneral({ phone: "abc" }), FIXED_TODAY).valid,
      false
    );
    assert.equal(
      validateContactEnquiry(baseGeneral({ phone: "123" }), FIXED_TODAY).valid,
      false
    );
  });
});

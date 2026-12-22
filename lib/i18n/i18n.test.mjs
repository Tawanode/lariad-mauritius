import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAlternatePaths,
  getLocaleFromPathname,
  localizeHref,
  normalizePublicLocale,
  stripLocalePrefix,
} from "./config.ts";
import { getDictionary, translateText } from "./translations.ts";
import { buildSmoobuLocalizedEmbedUrl } from "../integrations/smoobu/config.ts";

describe("Bilingual EN/FR i18n Helpers", () => {
  it("detects locale from pathname and normalizes locale values safely", () => {
    assert.equal(getLocaleFromPathname("/"), "en");
    assert.equal(getLocaleFromPathname("/rooms"), "en");
    assert.equal(getLocaleFromPathname("/booking?room=vanira-iti"), "en");
    assert.equal(getLocaleFromPathname("/fr"), "fr");
    assert.equal(getLocaleFromPathname("/fr/rooms"), "fr");
    assert.equal(getLocaleFromPathname("/fr/booking"), "fr");
    assert.equal(normalizePublicLocale("fr-PF"), "fr");
    assert.equal(normalizePublicLocale("en-US"), "en");
    assert.equal(normalizePublicLocale(null), "en");
  });

  it("strips and localizes internal public hrefs without breaking external or admin links", () => {
    assert.equal(stripLocalePrefix("/fr"), "/");
    assert.equal(stripLocalePrefix("/fr/"), "/");
    assert.equal(stripLocalePrefix("/fr/rooms"), "/rooms");
    assert.equal(stripLocalePrefix("/rooms"), "/rooms");

    assert.equal(localizeHref("/", "fr"), "/fr");
    assert.equal(localizeHref("/rooms", "fr"), "/fr/rooms");
    assert.equal(
      localizeHref("/booking?room=vanira-iti", "fr"),
      "/fr/booking?room=vanira-iti"
    );
    assert.equal(
      localizeHref("/fr/contact#enquiry-form", "en"),
      "/contact#enquiry-form"
    );
    assert.equal(localizeHref("/fr/rooms", "fr"), "/fr/rooms");
    assert.equal(localizeHref("https://wa.me/68989735576", "fr"), "https://wa.me/68989735576");
    assert.equal(localizeHref("tel:+68989735576", "fr"), "tel:+68989735576");
    assert.equal(localizeHref("/admin", "fr"), "/admin");
    assert.equal(localizeHref("/api/health", "fr"), "/api/health");
  });

  it("builds symmetric hreflang alternate paths", () => {
    assert.deepEqual(buildAlternatePaths("/"), { en: "/", fr: "/fr" });
    assert.deepEqual(buildAlternatePaths("/fr"), { en: "/", fr: "/fr" });
    assert.deepEqual(
      buildAlternatePaths("/fr/properties/lescale-vanille/rooms/vanira-iti"),
      {
        en: "/properties/lescale-vanille/rooms/vanira-iti",
        fr: "/fr/properties/lescale-vanille/rooms/vanira-iti",
      }
    );
  });

  it("translates curated hospitality labels cleanly and falls back gracefully", () => {
    assert.equal(translateText("Book Your Stay", "fr"), "Réserver votre séjour");
    assert.equal(translateText("Check Availability", "fr"), "Voir les disponibilités");
    assert.equal(translateText("Up to 4 guests", "fr"), "Jusqu'à 4 personnes");
    assert.equal(translateText("Rooms at L'Escale Vanille", "fr"), "Appartements à L'Escale Vanille");
    assert.equal(translateText("Custom client heading", "fr"), "Custom client heading");
    assert.equal(translateText("Book Your Stay", "en"), "Book Your Stay");
    assert.equal(getDictionary("fr").booking.allApartments, "Tous les appartements");
  });

  it("localizes official Smoobu booking-tool iframe endpoints between EN and FR", () => {
    assert.equal(
      buildSmoobuLocalizedEmbedUrl("https://login.smoobu.com/en/booking-tool/iframe/1948116", "fr"),
      "https://login.smoobu.com/fr/booking-tool/iframe/1948116"
    );
    assert.equal(
      buildSmoobuLocalizedEmbedUrl("https://login.smoobu.com/en/booking-tool/iframe/1948116/3589667", "fr"),
      "https://login.smoobu.com/fr/booking-tool/iframe/1948116/3589667"
    );
    assert.equal(
      buildSmoobuLocalizedEmbedUrl("https://login.smoobu.com/fr/booking-tool/iframe/1948116/3589666", "en"),
      "https://login.smoobu.com/en/booking-tool/iframe/1948116/3589666"
    );
  });
});

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { translateText } from "./translations.ts";
import { localizeHref } from "./config.ts";

const PUBLISHED_FAQS = [
  // Home (8)
  {
    q: "How far is L'Escale Vanille from Tahiti-Faa'a Airport?",
    a: "L'Escale Vanille is located 500 metres (roughly a 7-minute walk) from Tahiti-Faa'a International Airport at 2 Aroa Aline in Fa'a'ā. Airport shuttle service can also be arranged on request.",
    cta: "View arrival and nearby distances",
    href: "/experiences",
  },
  {
    q: "What accommodation options are available?",
    a: "L'Escale Vanille offers two apartments: Vanira Iti (Ground Floor Apartment) and Vanira Nui (Upstairs Apartment). Each accommodates up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.",
    cta: "Explore our apartments",
    href: "/rooms",
  },
  {
    q: "Do the apartments have private bathrooms?",
    a: "Yes. Both Vanira Iti and Vanira Nui include their own private bathroom.",
  },
  {
    q: "Are self-catering facilities available?",
    a: "Yes. Each apartment features air conditioning and its own kitchenette equipped for preparing simple meals, along with free high-speed Wi-Fi and access to the tropical garden.",
  },
  {
    q: "Is the accommodation suitable for overnight transit stays?",
    a: "Yes. Because the property sits just 500 metres from Tahiti-Faa'a International Airport in a quiet residential neighbourhood, it is well suited for overnight transit stops, early departures, and longer stays in Tahiti.",
  },
  {
    q: "What are the check-in and check-out times?",
    a: "Check-in and check-out are flexible and arranged on request directly with your hosts, Francky and Tevahine, so arrivals and departures align smoothly with your flight schedule.",
  },
  {
    q: "How far is the property from Papeete?",
    a: "Papeete Town Center, Marché de Papeete, and Vaima Shopping Center are approximately 7 km away—about a 12-minute drive from Fa'a'ā. Free private on-site parking and car or scooter rental assistance are available.",
    cta: "Explore Papeete and Tahiti attractions",
    href: "/experiences",
  },
  {
    q: "How can guests enquire or book directly with L'Escale Vanille?",
    a: "You can check availability directly through our online enquiry form or contact Francky and Tevahine by phone or WhatsApp at +689 89 73 55 76.",
    cta: "Visit Contact & Policies",
    href: "/contact",
  },
  // Rooms (8)
  {
    q: "What is the difference between Vanira Iti and Vanira Nui?",
    a: "Vanira Iti is our ground-floor apartment and Vanira Nui is our upstairs apartment. Both accommodate up to 4 guests with 1 bedroom, 1 private bathroom, and 2 double beds.",
    cta: "Compare both apartments side by side",
    href: "#compare-apartments",
  },
  {
    q: "How many guests can each apartment accommodate?",
    a: "Both Vanira Iti (Ground Floor) and Vanira Nui (Upstairs) accommodate up to 4 guests each.",
  },
  {
    q: "What bed configurations are available?",
    a: "Both Vanira Iti and Vanira Nui feature 1 bedroom with 2 double beds, accommodating up to 4 guests.",
  },
  {
    q: "Do both apartments have private bathrooms?",
    a: "Yes. Both Vanira Iti and Vanira Nui include their own private bathroom.",
  },
  {
    q: "Are the kitchenettes private or shared?",
    a: "Every apartment includes its own private kitchenette equipped for preparing simple meals, while outdoor garden seating and lounging spaces are shared among guests.",
  },
  {
    q: "Are the apartments air-conditioned and equipped with Wi-Fi?",
    a: "Yes. Both apartments feature air conditioning and complimentary high-speed Wi-Fi throughout the rooms and common areas.",
  },
  {
    q: "Is on-site parking available for guests?",
    a: "Yes. Guests have access to free private on-site parking as well as dedicated bicycle parking during their stay.",
  },
  {
    q: "How can guests check apartment availability and book directly?",
    a: "Submit a direct enquiry for Vanira Iti or Vanira Nui via our Contact or Booking page, or message us directly on WhatsApp at +689 89 73 55 76.",
    cta: "Go to Contact & Enquiries",
    href: "/contact",
  },
  // Experiences (8)
  {
    q: "What can I do near L'Escale Vanille?",
    a: "From Fa'a'ā, guests can easily reach Papeete Town Center, Marché de Papeete, and Vaima Shopping Center (each approximately 7 km / 12 minutes by car), as well as Fautaua Waterfall (~12 km) and Point Venus in Mahina (~20 km).",
    cta: "Browse nearby attractions",
    href: "#attractions",
  },
  {
    q: "How far is the property from Tahiti-Faa'a Airport?",
    a: "L'Escale Vanille sits approximately 500 metres (around a 7-minute walk) from Tahiti-Faa'a International Airport at 2 Aroa Aline in Fa'a'ā. Shuttle arrangements can also be requested directly through the hosts.",
    cta: "View airport arrival information",
    href: "#airport-access",
  },
  {
    q: "How can I travel from Fa'a'ā to Papeete?",
    a: "Papeete Town Center is roughly 7 km away (about a 12-minute drive). Visitors typically travel by rental car, scooter, or independent taxi. Free private on-site parking and bicycle parking are available if you hire a vehicle.",
  },
  {
    q: "What can I do during a short Tahiti stopover?",
    a: "Depending on flight timings and buffer allowance for airport procedures, guests with several spare hours often visit Papeete's waterfront, browse Marché de Papeete, or rest quietly in our tropical garden between flights.",
  },
  {
    q: "Are beaches accessible from the property?",
    a: "Yes. Point Venus in Mahina offers a historic lighthouse site and black sand beach approximately 20 km (~30 minutes by car) along Tahiti's north-east coast, alongside west-coast shoreline stops reachable by car or scooter.",
  },
  {
    q: "Where can I explore local markets and shopping in Tahiti?",
    a: "Marché de Papeete (~7 km) is Tahiti's vibrant central market for fresh produce, vanilla, black pearls, and local crafts. Nearby Vaima Shopping Center also offers shops, boutiques, and cafés in central Papeete.",
  },
  {
    q: "Can hosts Francky and Tevahine assist with local recommendations or transport?",
    a: "Yes. Your hosts are happy to share local tips for exploring Tahiti and Moorea, help coordinate car or scooter rentals, and arrange airport shuttle transfers on request.",
    cta: "Contact the property",
    href: "/contact",
  },
  {
    q: "Are the attractions and itineraries organized tours by L'Escale Vanille?",
    a: "No. All destinations, beaches, markets, and suggested itineraries on this page are independent travel recommendations to help you plan your stay. L'Escale Vanille provides self-catering holiday accommodation in Fa'a'ā rather than guided tours.",
    cta: "Explore our self-catering apartments",
    href: "/rooms",
  },
  // Contact (7)
  {
    q: "How can I book directly with L'Escale Vanille?",
    a: "Use the enquiry form on this page to send your preferred apartment, dates, and guest count via WhatsApp, or call us directly at +689 89 73 55 76. Sending an enquiry is the first step—availability and booking confirmation are arranged directly with you.",
    cta: "Explore our apartments",
    href: "/rooms",
  },
  {
    q: "What are your check-in and check-out arrangements?",
    a: "Check-in and check-out times are flexible upon request and are coordinated in advance based on your arrival and departure schedule. Please share your expected arrival time when enquiring so arrangements can be confirmed.",
  },
  {
    q: "Can I request an early or late arrival?",
    a: "Yes, early check-in or late arrival requests can be submitted through the enquiry form or via WhatsApp. Approval depends on apartment availability and must be confirmed before travel.",
  },
  {
    q: "How can I enquire about airport transportation?",
    a: "L'Escale Vanille is approximately 500 metres from Tahiti-Faa'a International Airport. You can enquire about airport shuttle arrangements or car and scooter rental assistance when messaging us on WhatsApp or in the special requests field.",
  },
  {
    q: "Are pets allowed at the property?",
    a: "Pets are not allowed because we have gentle dogs but they don't appreciate other animals.",
  },
  {
    q: "How can I modify an existing reservation or ask about cancellation conditions?",
    a: "For changes to an existing stay, cancellation terms, or refund questions, please contact us directly by phone or WhatsApp at +689 89 73 55 76 so we can confirm the conditions applicable to your booking.",
  },
  {
    q: "How can I obtain directions or speak to someone directly?",
    a: "Our full address is 2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia. You can open Google Maps directions in the location section below, message us on WhatsApp, or call +689 89 73 55 76. English and French are spoken.",
    cta: "Jump to map & directions",
    href: "#contact-location",
  },
];

describe("EN/FR FAQ Localization Coverage", () => {
  it("translates every published FAQ question, answer, and CTA label into French", () => {
    for (const faq of PUBLISHED_FAQS) {
      const qFr = translateText(faq.q, "fr");
      const aFr = translateText(faq.a, "fr");
      assert.notEqual(qFr, faq.q, `Untranslated FAQ question: ${faq.q}`);
      assert.notEqual(aFr, faq.a, `Untranslated FAQ answer: ${faq.a}`);

      if (faq.cta) {
        const ctaFr = translateText(faq.cta, "fr");
        assert.notEqual(ctaFr, faq.cta, `Untranslated FAQ CTA: ${faq.cta}`);
      }
      if (faq.href && faq.href.startsWith("/")) {
        assert.ok(
          localizeHref(faq.href, "fr").startsWith("/fr"),
          `FR FAQ href missing /fr prefix: ${faq.href}`
        );
      }
    }
  });

  it("uses the exact required French wording for the three home FAQ CTA labels", () => {
    assert.equal(
      translateText("View arrival and nearby distances", "fr"),
      "Consulter les informations d’arrivée et les distances"
    );
    assert.equal(
      translateText("Explore Papeete and Tahiti attractions", "fr"),
      "Découvrir Papeete et les attractions de Tahiti"
    );
    assert.equal(
      translateText("Visit Contact & Policies", "fr"),
      "Consulter les coordonnées et les conditions de séjour"
    );
  });

  it("preserves L'Escale Vanille, Vanira Iti, and Vanira Nui verbatim in French FAQs", () => {
    for (const brand of ["L'Escale Vanille", "Vanira Iti", "Vanira Nui"]) {
      for (const faq of PUBLISHED_FAQS) {
        if (faq.q.includes(brand)) {
          assert.ok(translateText(faq.q, "fr").includes(brand));
        }
        if (faq.a.includes(brand)) {
          assert.ok(translateText(faq.a, "fr").includes(brand));
        }
      }
    }
  });

  it("translates room card short descriptions and footer license strings", () => {
    assert.notEqual(
      translateText("Self-Catering Holiday Apartments (License 4801DTO-MT)", "fr"),
      "Self-Catering Holiday Apartments (License 4801DTO-MT)"
    );
    assert.equal(
      translateText("Self-Catering Holiday Apartments (License 4801DTO-MT)", "fr"),
      "Appartements de vacances indépendants (Licence 4801DTO-MT)"
    );
    assert.equal(translateText("English and French", "fr"), "Anglais et français");
    assert.ok(
      translateText(
        "Ground-floor self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.",
        "fr"
      ).startsWith("Appartement indépendant au rez-de-chaussée")
    );
    assert.ok(
      translateText(
        "Upstairs self-catering apartment at L'Escale Vanille sleeping up to 4 guests with 1 bedroom, 1 bathroom, and 2 double beds.",
        "fr"
      ).startsWith("Appartement indépendant à l'étage")
    );
  });

  it("protects brand names inside FAQ accordion components", () => {
    for (const rel of [
      "components/cms/CmsInteractiveLeaves.tsx",
      "components/public/FaqAccordion.tsx",
    ]) {
      const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      assert.match(src, /protectBrandNames\(/, `${rel} must call protectBrandNames`);
    }
  });
});

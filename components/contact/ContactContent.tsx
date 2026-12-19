import { Suspense } from "react";
import Link from "next/link";
import {
  ChevronRight,
  MessageCircle,
  Phone,
  MapPin,
  Clock,
  CigaretteOff,
  PawPrint,
  ShieldCheck,
  Car,
  Languages,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { propertyDetails } from "@/data/content";
import {
  getTahitiTodayIso,
  type PropertyEnquiryOption,
} from "@/lib/contact-enquiry";
import ContactEnquiryForm from "@/components/contact/ContactEnquiryForm";
import ContactLocationMap from "@/components/contact/ContactLocationMap";
import ContactFAQ from "@/components/contact/ContactFAQ";

const QUICK_WHATSAPP_URL = `https://wa.me/${propertyDetails.phoneDigits}?text=${encodeURIComponent(
  "Hello, I have an enquiry for L'Escale Vanille."
)}`;

const POLICIES = [
  {
    icon: Clock,
    title: "Check-in & Check-out",
    description:
      "Check-in and check-out are flexible upon request and arranged in advance. Please share your expected arrival time when enquiring so we can confirm availability for your schedule.",
  },
  {
    icon: CigaretteOff,
    title: "Smoking Policy",
    description:
      "All apartments are strictly non-smoking to keep interiors fresh for every guest. Designated outdoor smoking areas are available on the property.",
  },
  {
    icon: PawPrint,
    title: "Pet Policy",
    description:
      "Pets are allowed upon prior request and approval. Additional charges may apply, so please mention your pet before confirming a reservation.",
  },
  {
    icon: ShieldCheck,
    title: "House Rules",
    description:
      "No minimum age requirement for check-in. Bachelor/bachelorette parties and loud events are strictly prohibited to preserve the quiet residential neighbourhood.",
  },
  {
    icon: Car,
    title: "Parking & Arrival Arrangements",
    description:
      "Free private on-site parking and bicycle parking are available for guests. Airport shuttle service and car or scooter rental assistance can be enquired about in advance (subject to confirmation).",
  },
  {
    icon: Languages,
    title: "Reservations & Languages",
    description:
      "Direct enquiries are handled in English and French. For modification requests, cancellation terms, or specific stay conditions, please contact us directly before booking.",
  },
];

export default function ContactContent({
  properties,
}: {
  properties?: PropertyEnquiryOption[];
} = {}) {
  const initialTodayIso = getTahitiTodayIso();

  return (
    <div className="min-h-screen bg-[#F8F5EE] overflow-x-hidden">
      {/* 1. Breadcrumb & Minimal Text-Only Intro */}
      <section className="bg-[#F8F5EE] pt-24 sm:pt-28 pb-8 md:pb-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <nav aria-label="Breadcrumb" className="mb-6 md:mb-8">
            <ol className="flex items-center gap-2 font-button text-xs sm:text-[13px] text-[#62685F]">
              <li>
                <Link
                  href="/"
                  className="hover:text-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-3.5 h-3.5 text-[#62685F]/70" />
              </li>
              <li>
                <span aria-current="page" className="font-medium text-[#263E32]">
                  Contact &amp; Reservations
                </span>
              </li>
            </ol>
          </nav>

          <div className="max-w-[860px] mx-auto text-center">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              WE&apos;RE HERE TO HELP
            </p>
            <h1 className="font-display text-[36px] sm:text-[48px] lg:text-[60px] text-[#232923] font-normal leading-[1.08] tracking-[-0.01em] mb-4">
              Contact &amp; Reservations
            </h1>
            <p className="font-button text-[15px] sm:text-base lg:text-[17px] text-[#62685F] leading-[1.7] max-w-2xl mx-auto">
              Get in touch with L&apos;Escale Vanille in Fa&apos;a&apos;ā, Tahiti
              for accommodation enquiries, reservations, and arrival information.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Quick Contact Methods */}
      <section
        aria-labelledby="quick-contact-heading"
        className="bg-[#F8F5EE] pb-12 md:pb-16"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <h2 id="quick-contact-heading" className="sr-only">
            Contact Us
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {/* WhatsApp */}
            <a
              href={QUICK_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-[6px] border border-[#E6D4B7]/85 bg-white p-6 transition-colors hover:border-[#263E32]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
            >
              <div>
                <MessageCircle
                  className="w-7 h-7 text-[#263E32] mb-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="font-display text-[24px] lg:text-[26px] text-[#232923] font-normal leading-[1.2] mb-1.5">
                  WhatsApp
                </h3>
                <p className="font-button text-sm text-[#62685F] leading-[1.6] mb-4">
                  Message us directly for stay enquiries, flexible arrivals, or
                  general questions.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-semibold text-[#263E32] group-hover:underline underline-offset-4">
                <span>{propertyDetails.phone}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </span>
            </a>

            {/* Call Us */}
            <a
              href={`tel:${propertyDetails.phoneRaw}`}
              className="group flex flex-col justify-between rounded-[6px] border border-[#E6D4B7]/85 bg-white p-6 transition-colors hover:border-[#263E32]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
            >
              <div>
                <Phone
                  className="w-7 h-7 text-[#263E32] mb-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="font-display text-[24px] lg:text-[26px] text-[#232923] font-normal leading-[1.2] mb-1.5">
                  Call Us
                </h3>
                <p className="font-button text-sm text-[#62685F] leading-[1.6] mb-4">
                  Speak with L&apos;Escale Vanille directly by phone in English
                  or French.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-semibold text-[#263E32] group-hover:underline underline-offset-4">
                <span>{propertyDetails.phone}</span>
              </span>
            </a>

            {/* Directions */}
            <a
              href={propertyDetails.googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-[6px] border border-[#E6D4B7]/85 bg-white p-6 transition-colors hover:border-[#263E32]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
            >
              <div>
                <MapPin
                  className="w-7 h-7 text-[#263E32] mb-4"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <h3 className="font-display text-[24px] lg:text-[26px] text-[#232923] font-normal leading-[1.2] mb-1.5">
                  Find Us
                </h3>
                <p className="font-button text-sm text-[#62685F] leading-[1.6] mb-4">
                  2 Aroa Aline, 98702 Faa&apos;a, Tahiti &mdash; 500 m from
                  Tahiti-Faa&apos;a Airport.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 font-button text-xs sm:text-[13px] font-semibold text-[#263E32] group-hover:underline underline-offset-4">
                <span>Get Directions</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* 3. Enquiry Form Section */}
      <section
        id="enquiry-form"
        aria-labelledby="enquiry-form-heading"
        className="bg-[#F8F5EE] pb-14 md:pb-20 lg:pb-24 scroll-mt-24"
      >
        <div className="max-w-[880px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="text-center max-w-xl mx-auto mb-8 md:mb-10">
            <h2
              id="enquiry-form-heading"
              className="font-display text-[32px] sm:text-[42px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Enquire About Your Stay
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
              Choose an accommodation enquiry to share dates and guests, or
              select a general enquiry for a quick question.
            </p>
          </div>

          <Suspense
            fallback={
              <div className="bg-white rounded-[6px] border border-[#E6D4B7]/85 p-8 md:p-10 min-h-[420px]" />
            }
          >
            <ContactEnquiryForm
              initialTodayIso={initialTodayIso}
              properties={properties}
            />
          </Suspense>
        </div>
      </section>

      {/* 4. Property Policies & Arrival Info */}
      <section
        aria-labelledby="policies-heading"
        className="bg-white border-y border-[#E6D4B7]/60 py-14 md:py-20"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="max-w-[680px] mx-auto text-center mb-10 md:mb-12">
            <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
              PROPERTY POLICIES
            </p>
            <h2
              id="policies-heading"
              className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
            >
              Good to Know Before Your Stay
            </h2>
            <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
              Review important accommodation information and house guidelines
              before arranging your reservation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {POLICIES.map((policy) => {
              const Icon = policy.icon;
              return (
                <div
                  key={policy.title}
                  className="rounded-[6px] border border-[#E6D4B7]/75 bg-[#F8F5EE]/55 p-6 space-y-3"
                >
                  <Icon
                    className="w-6 h-6 text-[#263E32]"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                  <h3 className="font-display text-[24px] text-[#232923] font-normal leading-[1.2]">
                    {policy.title}
                  </h3>
                  <p className="font-button text-sm sm:text-[15px] text-[#62685F] leading-[1.7]">
                    {policy.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 text-center">
            <Link
              href="/rooms"
              className="inline-flex items-center gap-2 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
            >
              <span>View Apartments &amp; Capacities</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Location & Directions */}
      <section
        id="contact-location"
        aria-labelledby="location-heading"
        className="bg-[#F8F5EE] py-14 md:py-20 scroll-mt-24"
      >
        <div className="max-w-[1280px] mx-auto px-5 sm:px-6 md:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium">
                LOCATION &amp; DIRECTIONS
              </p>
              <h2
                id="location-heading"
                className="font-display text-[32px] sm:text-[42px] lg:text-[46px] text-[#232923] font-normal leading-[1.12]"
              >
                Visit L&apos;Escale Vanille
              </h2>
              <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.75]">
                Located on a quiet residential street in Fa&apos;a&apos;ā,
                approximately 500 metres from Tahiti-Faa&apos;a International
                Airport. Walking suitability depends on luggage and arrival time,
                so feel free to ask about transport options when enquiring.
              </p>

              <address className="not-italic space-y-2.5 pt-1 font-button text-sm sm:text-[15px] text-[#232923]">
                <div className="flex items-start gap-2.5">
                  <MapPin
                    className="w-4 h-4 text-[#263E32] shrink-0 mt-1"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <span>
                    <strong className="font-medium block">
                      {propertyDetails.name}
                    </strong>
                    {propertyDetails.address}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone
                    className="w-4 h-4 text-[#263E32] shrink-0"
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                  <a
                    href={`tel:${propertyDetails.phoneRaw}`}
                    className="hover:text-[#263E32] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                  >
                    {propertyDetails.phone}
                  </a>
                </div>
              </address>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 pt-2">
                <a
                  href={propertyDetails.googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-7 py-3.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F8F5EE]"
                >
                  <span>Get Directions</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
                <Link
                  href="/experiences"
                  className="inline-flex items-center justify-center sm:justify-start gap-1.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] hover:text-[#1C2F26] underline underline-offset-4 decoration-[#263E32]/40 hover:decoration-[#263E32] transition-colors py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span>Explore Nearby Attractions</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ContactLocationMap
                address={propertyDetails.address}
                directionsUrl={propertyDetails.googleMapsDirectionsUrl}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 6. Frequently Asked Questions */}
      <section
        aria-labelledby="contact-faq-heading"
        className="bg-white border-t border-[#E6D4B7]/60 py-14 md:py-20"
      >
        <ContactFAQ />
      </section>

      {/* 7. Compact Final Communication Strip */}
      <section
        aria-labelledby="final-contact-heading"
        className="bg-[#E6D4B7] py-12 md:py-16"
      >
        <div className="max-w-[740px] mx-auto px-5 sm:px-6 text-center">
          <h2
            id="final-contact-heading"
            className="font-display text-[32px] sm:text-[40px] text-[#263E32] font-normal leading-[1.12] mb-2.5"
          >
            Still Have a Question?
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#263E32]/85 leading-[1.65] mb-6">
            Reach out to L&apos;Escale Vanille directly by WhatsApp or phone for
            assistance with your stay in Fa&apos;a&apos;ā.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <a
              href={QUICK_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-7 py-3.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#F8F5EE] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E6D4B7]"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>WhatsApp Us</span>
            </a>
            <a
              href={`tel:${propertyDetails.phoneRaw}`}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#263E32]/55 hover:border-[#263E32] hover:bg-[#263E32]/8 px-7 py-3.5 font-button text-xs sm:text-[13px] font-semibold uppercase tracking-[0.14em] text-[#263E32] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-2 focus-visible:ring-offset-[#E6D4B7]"
            >
              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Call Property</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

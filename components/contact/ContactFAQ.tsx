"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";

interface ContactFAQItem {
  id: string;
  question: string;
  answer: string;
  link?: {
    href: string;
    label: string;
  };
}

const CONTACT_FAQS: ContactFAQItem[] = [
  {
    id: "book-directly",
    question: "How can I book directly with L'Escale Vanille?",
    answer:
      "Use the enquiry form on this page to send your preferred apartment, dates, and guest count via WhatsApp, or call us directly at +689 89 73 55 76. Sending an enquiry is the first step—availability and booking confirmation are arranged directly with you.",
    link: {
      href: "/rooms",
      label: "Explore our apartments",
    },
  },
  {
    id: "check-in-out",
    question: "What are your check-in and check-out arrangements?",
    answer:
      "Check-in and check-out times are flexible upon request and are coordinated in advance based on your arrival and departure schedule. Please share your expected arrival time when enquiring so arrangements can be confirmed.",
  },
  {
    id: "early-late-arrival",
    question: "Can I request an early or late arrival?",
    answer:
      "Yes, early check-in or late arrival requests can be submitted through the enquiry form or via WhatsApp. Approval depends on apartment availability and must be confirmed before travel.",
  },
  {
    id: "airport-transport",
    question: "How can I enquire about airport transportation?",
    answer:
      "L'Escale Vanille is approximately 500 metres from Tahiti-Faa'a International Airport. You can enquire about airport shuttle arrangements or car and scooter rental assistance when messaging us on WhatsApp or in the special requests field.",
  },
  {
    id: "pets-policy",
    question: "Are pets allowed at the property?",
    answer:
      "Pets may be allowed upon prior request, and additional charges may apply. Please mention your pet in your enquiry before confirming a reservation so approval and any applicable conditions can be shared.",
  },
  {
    id: "modify-cancel",
    question:
      "How can I modify an existing reservation or ask about cancellation conditions?",
    answer:
      "For changes to an existing stay, cancellation terms, or refund questions, please contact us directly by phone or WhatsApp at +689 89 73 55 76 so we can confirm the conditions applicable to your booking.",
  },
  {
    id: "directions-and-contact",
    question: "How can I obtain directions or speak to someone directly?",
    answer:
      "Our full address is 2 Aroa Aline, 98702 Faa'a, Tahiti, French Polynesia. You can open Google Maps directions in the location section below, message us on WhatsApp, or call +689 89 73 55 76. English and French are spoken.",
    link: {
      href: "#contact-location",
      label: "Jump to map & directions",
    },
  },
];

export default function ContactFAQ() {
  const [openId, setOpenId] = useState<string | null>(CONTACT_FAQS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="font-button text-xs sm:text-[13px] uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
          RESERVATION &amp; ARRIVAL HELP
        </p>
        <h2
          id="contact-faq-heading"
          className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
        >
          Frequently Asked Questions
        </h2>
        <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
          Common questions about direct enquiries, arrival arrangements,
          policies, and reaching L&apos;Escale Vanille in Fa&apos;a&apos;ā.
        </p>
      </div>

      <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
        {CONTACT_FAQS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `contact-faq-panel-${item.id}`;
          const buttonId = `contact-faq-button-${item.id}`;

          return (
            <div key={item.id}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className="w-full py-5 sm:py-6 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span className="font-button text-[16px] sm:text-[18px] font-medium text-[#232923] group-hover:text-[#263E32] transition-colors leading-snug">
                    {item.question}
                  </span>
                  <span
                    className="w-8 h-8 flex items-center justify-center shrink-0 text-[#263E32]"
                    aria-hidden="true"
                  >
                    {isOpen ? (
                      <Minus className="w-4 h-4" strokeWidth={1.75} />
                    ) : (
                      <Plus className="w-4 h-4" strokeWidth={1.75} />
                    )}
                  </span>
                </button>
              </h3>

              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                aria-hidden={!isOpen}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${
                  isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="pb-6 pr-8 space-y-2.5">
                    <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7]">
                      {item.answer}
                    </p>
                    {item.link && (
                      <Link
                        href={item.link.href}
                        tabIndex={isOpen ? 0 : -1}
                        className="inline-block font-button text-xs sm:text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                      >
                        {item.link.label}
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  link?: {
    href: string;
    label: string;
  };
}

const HOMEPAGE_FAQS: FAQItem[] = [
  {
    id: "airport-distance",
    question: "How far is L'Escale Vanille from Tahiti-Faa'a Airport?",
    answer:
      "L'Escale Vanille is located 500 metres (roughly a 7-minute walk) from Tahiti-Faa'a International Airport at 2 Aroa Aline in Fa'a'ā. Airport shuttle service can also be arranged on request.",
    link: {
      href: "/experiences",
      label: "View arrival and nearby distances",
    },
  },
  {
    id: "accommodation-options",
    question: "What accommodation options are available?",
    answer:
      "Guests can choose between a Self-Catering Studio Apartment sleeping up to 2 guests (with one double bed) and a One-Bedroom Holiday Apartment sleeping up to 4 guests (with one double bed and two sofa beds).",
    link: {
      href: "/rooms",
      label: "Explore our apartments",
    },
  },
  {
    id: "private-bathrooms",
    question: "Do the apartments have private bathrooms?",
    answer:
      "Yes. Both the Studio Apartment and One-Bedroom Holiday Apartment include a private en-suite bathroom with a hot-water shower, fresh towels, and complimentary toiletries.",
  },
  {
    id: "self-catering",
    question: "Are self-catering facilities available?",
    answer:
      "Yes. Each apartment features air conditioning and its own kitchenette equipped for preparing simple meals, along with free high-speed Wi-Fi and access to the tropical garden.",
  },
  {
    id: "transit-stays",
    question: "Is the accommodation suitable for overnight transit stays?",
    answer:
      "Yes. Because the property sits just 500 metres from Tahiti-Faa'a International Airport in a quiet residential neighbourhood, it is well suited for overnight transit stops, early departures, and longer stays in Tahiti.",
  },
  {
    id: "check-in-out",
    question: "What are the check-in and check-out times?",
    answer:
      "Check-in and check-out are flexible and arranged on request directly with your hosts, Francky and Tevahine, so arrivals and departures align smoothly with your flight schedule.",
  },
  {
    id: "papeete-travel",
    question: "How far is the property from Papeete?",
    answer:
      "Papeete Town Center, Marché de Papeete, and Vaima Shopping Center are approximately 7 km away—about a 12-minute drive from Fa'a'ā. Free private on-site parking and car or scooter rental assistance are available.",
    link: {
      href: "/experiences",
      label: "Explore Papeete and Tahiti attractions",
    },
  },
  {
    id: "direct-booking",
    question: "How can guests enquire or book directly with L'Escale Vanille?",
    answer:
      "You can check availability directly through our online enquiry form or contact Francky and Tevahine by phone or WhatsApp at +689 89 73 55 76.",
    link: {
      href: "/contact",
      label: "Visit Contact & Policies",
    },
  },
];

export default function HomepageFAQ() {
  const [openId, setOpenId] = useState<string | null>(HOMEPAGE_FAQS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <section
      aria-labelledby="faq-heading"
      className="bg-[#F8F5EE] py-12 md:py-24 lg:py-28"
    >
      <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
        <div className="text-center max-w-xl mx-auto mb-10 md:mb-12">
          <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
            PRACTICAL DETAILS
          </p>
          <h2
            id="faq-heading"
            className="font-display text-[32px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
          >
            Frequently Asked Questions
          </h2>
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
            Essential information to help you plan your arrival and stay in Fa&apos;a&apos;ā, Tahiti.
          </p>
        </div>

        <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
          {HOMEPAGE_FAQS.map((item) => {
            const isOpen = openId === item.id;
            const panelId = `faq-panel-${item.id}`;
            const buttonId = `faq-button-${item.id}`;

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
                      <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
                        {item.answer}
                      </p>
                      {item.link && (
                        <Link
                          href={item.link.href}
                          tabIndex={isOpen ? 0 : -1}
                          className="inline-block font-button text-xs sm:text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors"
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
    </section>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";

interface RoomsFAQItem {
  id: string;
  question: string;
  answer: string;
  link?: {
    href: string;
    label: string;
  };
}

const ROOMS_FAQS: RoomsFAQItem[] = [
  {
    id: "difference-between-apartments",
    question:
      "What is the difference between the studio and one-bedroom apartment?",
    answer:
      "The Self-Catering Studio Apartment is tailored for solo travellers or couples (up to 2 guests) with one double bed, whereas the One-Bedroom Holiday Apartment accommodates families or small groups of up to 4 guests with one double bed and two sofa beds.",
    link: {
      href: "#compare-apartments",
      label: "Compare both apartments side by side",
    },
  },
  {
    id: "guest-capacity",
    question: "How many guests can each apartment accommodate?",
    answer:
      "The Self-Catering Studio Apartment sleeps up to 2 guests, and the One-Bedroom Holiday Apartment sleeps up to 4 guests.",
  },
  {
    id: "bed-configurations",
    question: "What bed configurations are available?",
    answer:
      "Our Studio Apartment includes 1 double bed with fresh bed linens. Our One-Bedroom Holiday Apartment provides 1 double bed plus 2 sofa beds.",
  },
  {
    id: "private-bathrooms",
    question: "Do both apartments have private bathrooms?",
    answer:
      "Yes. Both accommodation options feature their own private bathroom equipped with a shower (plus bath/shower in the one-bedroom apartment), bath towels, and complimentary toiletries.",
  },
  {
    id: "private-kitchenettes",
    question: "Are the kitchenettes private or shared?",
    answer:
      "Every apartment includes its own private kitchenette equipped for preparing simple meals, while outdoor garden seating and lounging spaces are shared among guests.",
  },
  {
    id: "ac-and-wifi",
    question: "Are the apartments air-conditioned and equipped with Wi-Fi?",
    answer:
      "Yes. Both apartments feature air conditioning and complimentary high-speed Wi-Fi throughout the rooms and common areas.",
  },
  {
    id: "guest-parking",
    question: "Is on-site parking available for guests?",
    answer:
      "Yes. Guests have access to free private on-site parking as well as dedicated bicycle parking during their stay.",
  },
  {
    id: "availability-enquiry",
    question: "How can guests check apartment availability and book directly?",
    answer:
      "Select either Check Studio Availability or Check Apartment Availability on this page to send your preferred dates directly to hosts Francky and Tevahine, or reach out via phone or WhatsApp at +689 89 73 55 76.",
    link: {
      href: "/contact",
      label: "Go to Contact & Enquiries",
    },
  },
];

export default function RoomsFAQ() {
  const [openId, setOpenId] = useState<string | null>(ROOMS_FAQS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
          APARTMENT QUESTIONS
        </p>
        <h2
          id="rooms-faq-heading"
          className="font-display text-[30px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
        >
          Frequently Asked Questions About Our Apartments
        </h2>
        <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
          Helpful details on layouts, sleeping arrangements, private facilities, and booking directly at L&apos;Escale Vanille.
        </p>
      </div>

      <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
        {ROOMS_FAQS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `rooms-faq-panel-${item.id}`;
          const buttonId = `rooms-faq-button-${item.id}`;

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
  );
}

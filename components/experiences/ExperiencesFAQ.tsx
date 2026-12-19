"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";

interface TravelFAQItem {
  id: string;
  question: string;
  answer: string;
  link?: {
    href: string;
    label: string;
  };
}

const TRAVEL_FAQS: TravelFAQItem[] = [
  {
    id: "what-to-do-nearby",
    question: "What can I do near L'Escale Vanille?",
    answer:
      "From Fa'a'ā, guests can easily reach Papeete Town Center, Marché de Papeete, and Vaima Shopping Center (each approximately 7 km / 12 minutes by car), as well as Fautaua Waterfall (~12 km) and Point Venus in Mahina (~20 km).",
    link: {
      href: "#attractions",
      label: "Browse nearby attractions",
    },
  },
  {
    id: "airport-distance",
    question: "How far is the property from Tahiti-Faa'a Airport?",
    answer:
      "L'Escale Vanille sits approximately 500 metres (around a 7-minute walk) from Tahiti-Faa'a International Airport at 2 Aroa Aline in Fa'a'ā. Shuttle arrangements can also be requested directly through the hosts.",
    link: {
      href: "#airport-access",
      label: "View airport arrival information",
    },
  },
  {
    id: "travel-to-papeete",
    question: "How can I travel from Fa'a'ā to Papeete?",
    answer:
      "Papeete Town Center is roughly 7 km away (about a 12-minute drive). Visitors typically travel by rental car, scooter, or independent taxi. Free private on-site parking and bicycle parking are available if you hire a vehicle.",
  },
  {
    id: "short-stopover",
    question: "What can I do during a short Tahiti stopover?",
    answer:
      "Depending on flight timings and buffer allowance for airport procedures, guests with several spare hours often visit Papeete's waterfront, browse Marché de Papeete, or rest quietly in our tropical garden between flights.",
  },
  {
    id: "beaches-accessible",
    question: "Are beaches accessible from the property?",
    answer:
      "Yes. Point Venus in Mahina offers a historic lighthouse site and black sand beach approximately 20 km (~30 minutes by car) along Tahiti's north-east coast, alongside west-coast shoreline stops reachable by car or scooter.",
  },
  {
    id: "local-markets",
    question: "Where can I explore local markets and shopping in Tahiti?",
    answer:
      "Marché de Papeete (~7 km) is Tahiti's vibrant central market for fresh produce, vanilla, black pearls, and local crafts. Nearby Vaima Shopping Center also offers shops, boutiques, and cafés in central Papeete.",
  },
  {
    id: "host-recommendations",
    question:
      "Can hosts Francky and Tevahine assist with local recommendations or transport?",
    answer:
      "Yes. Your hosts are happy to share local tips for exploring Tahiti and Moorea, help coordinate car or scooter rentals, and arrange airport shuttle transfers on request.",
    link: {
      href: "/contact",
      label: "Contact the property",
    },
  },
  {
    id: "independent-recommendations",
    question:
      "Are the attractions and itineraries organized tours by L'Escale Vanille?",
    answer:
      "No. All destinations, beaches, markets, and suggested itineraries on this page are independent travel recommendations to help you plan your stay. L'Escale Vanille provides self-catering holiday accommodation in Fa'a'ā rather than guided tours.",
    link: {
      href: "/rooms",
      label: "Explore our self-catering apartments",
    },
  },
];

export default function ExperiencesFAQ() {
  const [openId, setOpenId] = useState<string | null>(TRAVEL_FAQS[0].id);

  const toggleItem = (id: string) => {
    setOpenId((current) => (current === id ? null : id));
  };

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
          TRAVEL QUESTIONS
        </p>
        <h2
          id="travel-faq-heading"
          className="font-display text-[30px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
        >
          Planning Your Tahiti Visit
        </h2>
        <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
          Practical answers about exploring Tahiti, getting around from Fa&apos;a&apos;ā, and making the most of your island time.
        </p>
      </div>

      <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
        {TRAVEL_FAQS.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `travel-faq-panel-${item.id}`;
          const buttonId = `travel-faq-button-${item.id}`;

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

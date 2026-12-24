"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";
import type { PublicFaqItem } from "@/types/domain";
import { protectBrandNames } from "@/components/global/BrandText";

interface FaqAccordionProps {
  items: PublicFaqItem[];
  idPrefix: string;
  eyebrow?: string;
  heading?: string;
  description?: string;
}

export default function FaqAccordion({
  items,
  idPrefix,
  eyebrow = "PRACTICAL DETAILS",
  heading = "Frequently Asked Questions",
  description,
}: FaqAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null);

  if (items.length === 0) return null;

  return (
    <div className="max-w-[920px] mx-auto px-5 sm:px-6 md:px-8">
      <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
        <p className="font-button text-xs uppercase tracking-[0.22em] text-[#263E32] font-medium mb-3">
          {eyebrow}
        </p>
        <h2
          id={`${idPrefix}-heading`}
          className="font-display text-[30px] sm:text-[40px] lg:text-[46px] text-[#232923] font-normal leading-[1.12] mb-3"
        >
          {heading}
        </h2>
        {description ? (
          <p className="font-button text-[15px] sm:text-base text-[#62685F] leading-[1.7] font-normal">
            {description}
          </p>
        ) : null}
      </div>

      <div className="border-t border-b border-[#E6D4B7]/85 divide-y divide-[#E6D4B7]/85">
        {items.map((item) => {
          const isOpen = openId === item.id;
          const panelId = `${idPrefix}-panel-${item.id}`;
          const buttonId = `${idPrefix}-button-${item.id}`;

          return (
            <div key={item.id}>
              <h3>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenId((cur) => (cur === item.id ? null : item.id))}
                  className="w-full py-5 sm:py-6 flex items-center justify-between gap-4 text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                >
                  <span className="font-button text-[16px] sm:text-[18px] font-medium text-[#232923] group-hover:text-[#263E32] transition-colors leading-snug">
                    {protectBrandNames(item.question)}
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
                      {protectBrandNames(item.answer)}
                    </p>
                    {item.ctaHref && item.ctaLabel ? (
                      <Link
                        href={item.ctaHref}
                        tabIndex={isOpen ? 0 : -1}
                        className="inline-block font-button text-xs sm:text-[13px] font-medium text-[#263E32] border-b border-[#263E32]/40 hover:border-[#263E32] pb-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-xs"
                      >
                        {item.ctaLabel}
                      </Link>
                    ) : null}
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

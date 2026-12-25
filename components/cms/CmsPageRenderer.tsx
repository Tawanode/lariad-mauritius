"use client";

import { EyeOff } from "lucide-react";
import type { CmsRenderData } from "@/lib/cms/render-types";
import {
  resolvePreviewSections,
  type CmsPreviewMode,
} from "@/lib/cms/preview-state";
import { SECTION_REGISTRY_META } from "@/lib/cms/registry";
import BookingReviewBanner from "@/components/home/BookingReviewBanner";
import { CmsSectionRenderer } from "./CmsSectionRenderer";

export function CmsPageRenderer({
  data,
  isPreview = false,
  previewMode = "full",
  selectedSectionId = null,
  onSelectSection,
}: {
  data: CmsRenderData;
  isPreview?: boolean;
  previewMode?: CmsPreviewMode;
  selectedSectionId?: string | null;
  onSelectSection?: (sectionId: string) => void;
}) {
  const resolution = resolvePreviewSections(data.sections, {
    mode: isPreview ? previewMode : "full",
    selectedSectionId: isPreview ? selectedSectionId : null,
  });

  if (resolution.sections.length === 0) {
    return (
      <div className="min-h-[320px] flex items-center justify-center bg-[#F8F5EE] px-6 py-20 text-center">
        <p className="font-button text-sm text-[#62685F]">
          {resolution.emptyReason === "no_selection"
            ? "Select a section from the left panel to preview and edit it here."
            : "No visible sections are currently configured for this page."}
        </p>
      </div>
    );
  }

  const firstHeroId =
    data.slug === "home"
      ? resolution.sections.find(
          (s) => s.sectionType === "hero_full" || s.sectionType === "hero_minimal"
        )?.id ?? null
      : null;

  const interactive = Boolean(isPreview && onSelectSection);

  return (
    <div className="flex flex-col w-full overflow-x-hidden">
      {isPreview && previewMode === "selected" && resolution.selectedIsHidden && (
        <div
          role="status"
          className="flex items-center justify-center gap-2 border-b border-[#B87D3B]/40 bg-[#B87D3B]/12 px-4 py-2 text-xs font-medium text-[#6B4214]"
        >
          <EyeOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Hidden section — not shown in Full Page mode or on the live site until made visible.
          </span>
        </div>
      )}

      {resolution.sections.map((section, idx) => {
        const isSelected = Boolean(isPreview && selectedSectionId === section.id);
        const label =
          SECTION_REGISTRY_META[section.sectionType]?.label ?? section.sectionType;

        const sectionNode = (
          <CmsSectionRenderer
            section={section}
            data={data}
            isPreview={isPreview}
            isFirstSection={idx === 0}
          />
        );

        return (
          <div key={section.id} className="contents">
            {interactive ? (
              <div
                data-preview-section-id={section.id}
                role="button"
                tabIndex={0}
                aria-label={`Select ${label} section`}
                aria-pressed={isSelected}
                onClick={(e) => {
                  const target = e.target as HTMLElement | null;
                  if (target?.closest("a")) {
                    e.preventDefault();
                  }
                  onSelectSection?.(section.id);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectSection?.(section.id);
                  }
                }}
                className={`group relative cursor-pointer transition-shadow focus-visible:outline-none ${
                  isSelected
                    ? "ring-2 ring-inset ring-[#263E32] shadow-[inset_0_0_0_2px_rgba(38,62,50,0.9)]"
                    : "hover:ring-2 hover:ring-inset hover:ring-[#263E32]/40"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 rounded-[4px] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] shadow-xs transition-opacity ${
                    isSelected
                      ? "bg-[#263E32] text-[#F8F5EE] opacity-100"
                      : "bg-[#263E32]/85 text-[#F8F5EE] opacity-0 group-hover:opacity-100"
                  }`}
                >
                  <span>{label}</span>
                  {!section.isVisible && (
                    <span className="rounded bg-[#E6D4B7]/25 px-1 text-[9px]">
                      Hidden
                    </span>
                  )}
                </span>
                {sectionNode}
              </div>
            ) : (
              <div data-preview-section-id={section.id}>{sectionNode}</div>
            )}

            {firstHeroId &&
            section.id === firstHeroId &&
            (!isPreview || previewMode === "full") ? (
              <BookingReviewBanner
                locale={data.locale ?? "en"}
                config={data.bookingComReview}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

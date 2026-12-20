import type { CmsRenderData } from "@/lib/cms/render-types";
import { CmsSectionRenderer } from "./CmsSectionRenderer";

export function CmsPageRenderer({
  data,
  isPreview = false,
}: {
  data: CmsRenderData;
  isPreview?: boolean;
}) {
  const visibleSections = data.sections.filter((s) => s.isVisible && !s.isDeletedDraft);

  if (visibleSections.length === 0) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center bg-[#F8F5EE] px-6 py-20 text-center">
        <p className="font-button text-sm text-[#62685F]">
          No visible sections are currently configured for this page.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full overflow-x-hidden">
      {visibleSections.map((section, idx) => (
        <CmsSectionRenderer
          key={section.id}
          section={section}
          data={data}
          isPreview={isPreview}
          isFirstSection={idx === 0}
        />
      ))}
    </div>
  );
}

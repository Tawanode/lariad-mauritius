import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import {
  getAdminCmsPageDetail,
  listAdminCmsMediaOptions,
  listAdminCmsRevisions,
} from "@/lib/admin/cms-repositories";
import { buildCmsRenderData } from "@/lib/cms/public-data";
import { CmsPageRenderer } from "@/components/cms/CmsPageRenderer";

export const metadata: Metadata = {
  title: "Draft Preview | L'Escale Vanille Admin",
  robots: { index: false, follow: false },
};

export default async function PreviewCmsPage({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ revisionId?: string }>;
}) {
  const [session, { pageId }, { revisionId }] = await Promise.all([
    requireAdminSession({ module: "pages" }),
    params,
    searchParams,
  ]);

  const [detail, mediaOptions, revisions] = await Promise.all([
    getAdminCmsPageDetail(pageId),
    listAdminCmsMediaOptions(),
    revisionId ? listAdminCmsRevisions(pageId) : Promise.resolve(null),
  ]);

  if (!detail) notFound();

  if (
    session.profile.role !== "super_admin" &&
    (!detail.propertyId || !session.assignedPropertyIds.includes(detail.propertyId))
  ) {
    notFound();
  }

  let sectionsToRender = detail.sections.filter((s) => !s.isDeletedDraft);
  let label = `Saved Draft v${detail.draftVersion} (excludes unsaved editor edits)`;

  if (revisionId) {
    const match = (revisions ?? []).find((r) => r.id === revisionId);
    if (!match) notFound();
    sectionsToRender = match.snapshot;
    label = `Historical Revision v${match.versionNumber}`;
  }

  const renderData = await buildCmsRenderData({
    pageId: detail.id,
    slug: detail.slug,
    title: detail.title,
    pageType: detail.pageType,
    sections: sectionsToRender,
    seo: null,
  });

  // Include admin-accessible draft media in authenticated preview only
  const previewMediaMap = { ...renderData.mediaMap };
  for (const m of mediaOptions) {
    previewMediaMap[m.id] = { id: m.id, url: m.url, alt: m.alt, caption: m.caption };
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#B87D3B]/45 bg-[#B87D3B]/10 px-4 py-2.5 text-xs text-[#6B4214]">
        <div className="flex items-center gap-2 font-medium">
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Authenticated Preview — <strong>{detail.title}</strong> ({label}). Not indexed and never cached publicly.
          </span>
        </div>
        <Link
          href={`/admin/pages/${detail.id}`}
          className="rounded-[4px] border border-[#6B4214]/40 bg-white px-3 py-1 font-semibold text-[#232923] hover:bg-[#F8F5EE]"
        >
          Back to Editor
        </Link>
      </div>

      <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]">
        <CmsPageRenderer
          data={{
            ...renderData,
            mediaMap: previewMediaMap,
          }}
          isPreview
        />
      </div>
    </div>
  );
}

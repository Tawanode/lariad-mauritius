import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import {
  getAdminCmsPageDetail,
  listAdminCmsMediaOptions,
} from "@/lib/admin/cms-repositories";
import { buildCmsRenderData } from "@/lib/cms/public-data";
import { getPublishedBrandSettings } from "@/lib/repositories";
import { PreviewFrameClient } from "@/components/admin/pages/PreviewFrameClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Embedded Draft Preview | L'Escale Vanille Admin",
  robots: { index: false, follow: false },
};

export default async function EmbeddedPreviewFramePage({
  params,
}: {
  params: Promise<{ pageId: string }>;
}) {
  const [session, { pageId }] = await Promise.all([
    requireAdminSession({ module: "pages" }),
    params,
  ]);

  const [detail, mediaOptions, brand] = await Promise.all([
    getAdminCmsPageDetail(pageId),
    listAdminCmsMediaOptions(),
    getPublishedBrandSettings(),
  ]);

  if (!detail) notFound();

  if (
    session.profile.role !== "super_admin" &&
    (!detail.propertyId || !session.assignedPropertyIds.includes(detail.propertyId))
  ) {
    notFound();
  }

  const renderData = await buildCmsRenderData({
    pageId: detail.id,
    slug: detail.slug,
    title: detail.title,
    pageType: detail.pageType,
    sections: detail.sections.filter((s) => !s.isDeletedDraft),
    seo: null,
  });

  const previewMediaMap = { ...renderData.mediaMap };
  for (const m of mediaOptions) {
    previewMediaMap[m.id] = {
      id: m.id,
      url: m.url,
      alt: m.alt,
      caption: m.caption,
    };
  }

  return (
    <PreviewFrameClient
      initialRenderData={{
        ...renderData,
        mediaMap: previewMediaMap,
        bookingComReview: brand.bookingComReview,
      }}
    />
  );
}

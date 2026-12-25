import { notFound } from "next/navigation";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import {
  getAdminCmsPageDetail,
  listAdminCmsMediaOptions,
} from "@/lib/admin/cms-repositories";
import { buildCmsRenderData } from "@/lib/cms/public-data";
import { getPublishedBrandSettings } from "@/lib/repositories";
import { PageEditorClient } from "@/components/admin/pages/PageEditorClient";


export default async function EditCmsPage({
  params,
}: {
  params: Promise<{ pageId: string }>;
}) {
  const session = await requireAdminSession({ module: "pages" });
  const { pageId } = await params;

  const [detail, mediaOptions, brand] = await Promise.all([
    getAdminCmsPageDetail(pageId),
    listAdminCmsMediaOptions(),
    getPublishedBrandSettings(),
  ]);

  if (!detail) notFound();

  const basePreviewData = await buildCmsRenderData({
    pageId: detail.id,
    slug: detail.slug,
    title: detail.title,
    pageType: detail.pageType,
    versionNumber: detail.publishedVersion ?? undefined,
    sections: detail.sections,
    seo: null,
  });

  basePreviewData.bookingComReview = brand.bookingComReview;

  return (
    <PageEditorClient
      initialDetail={detail}
      mediaOptions={mediaOptions}
      basePreviewData={basePreviewData}
      canPublish={canPublishContent(session.profile)}
    />
  );
}

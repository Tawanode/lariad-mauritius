import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminPropertyPreviewData } from "@/lib/admin/repositories";
import PropertyDetailView from "@/components/properties/PropertyDetailView";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Draft Preview",
  robots: { index: false, follow: false },
};

export default async function PropertyDraftPreviewPage({
  params,
}: {
  params: Promise<{ propertyId: string }>;
}) {
  const { propertyId } = await params;
  const session = await requireAdminSession({
    module: "properties",
    propertyId,
  });

  const preview = await getAdminPropertyPreviewData(session, propertyId);
  if (!preview) notFound();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#B87D3B]/45 bg-[#B87D3B]/[0.1] px-4 py-3 text-xs text-[#5A3912]">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Authenticated Draft Preview</span>
          <StatusBadge status={preview.status} />
          {preview.hasUnpublishedChanges && (
            <StatusBadge status="unpublished_changes" />
          )}
          <span className="hidden sm:inline">
            &middot; Private draft images are shown via short-lived signed URLs.
          </span>
        </div>
        <Link
          href={`/admin/properties/${propertyId}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#263E32] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Editor</span>
        </Link>
      </div>

      <div className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-[#F8F5EE]">
        <PropertyDetailView property={preview.detail} />
      </div>
    </div>
  );
}

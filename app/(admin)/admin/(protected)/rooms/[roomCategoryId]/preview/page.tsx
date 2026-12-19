import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/session";
import { getAdminRoomPreviewData } from "@/lib/admin/repositories";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Accommodation Draft Preview",
  robots: { index: false, follow: false },
};

export default async function RoomDraftPreviewPage({
  params,
}: {
  params: Promise<{ roomCategoryId: string }>;
}) {
  const { roomCategoryId } = await params;
  const session = await requireAdminSession({ module: "rooms" });
  const preview = await getAdminRoomPreviewData(session, roomCategoryId);
  if (!preview) notFound();

  const { room, property, gallery } = preview.detail;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[6px] border border-[#B87D3B]/45 bg-[#B87D3B]/[0.1] px-4 py-3 text-xs text-[#5A3912]">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Authenticated Draft Preview</span>
          <StatusBadge status={preview.status} />
          {preview.hasUnpublishedChanges && (
            <StatusBadge status="unpublished_changes" />
          )}
        </div>
        <Link
          href={`/admin/rooms/${roomCategoryId}`}
          className="inline-flex items-center gap-1.5 font-semibold text-[#263E32] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Room Editor</span>
        </Link>
      </div>

      <article className="overflow-hidden rounded-[6px] border border-[#E6D4B7] bg-white">
        {room.heroImage && (
          <div className="aspect-[16/7] w-full bg-[#F8F5EE]">
            <img
              src={room.heroImage.url}
              alt={room.heroImage.alt}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="p-6 sm:p-8 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#62685F]">
              {property.name}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold text-[#232923]">
              {room.name}
            </h1>
            <p className="mt-2 text-sm text-[#62685F]">
              Max {room.maxGuests} guests
              {room.bedConfiguration ? ` · ${room.bedConfiguration}` : ""}
              {room.sizeSqm ? ` · ${room.sizeSqm} m²` : ""}
            </p>
          </div>
          {room.shortDescription && (
            <p className="text-sm text-[#232923] leading-[1.65]">
              {room.shortDescription}
            </p>
          )}
          {room.fullDescription && (
            <p className="text-sm text-[#62685F] leading-[1.7] whitespace-pre-line">
              {room.fullDescription}
            </p>
          )}
          {room.amenities.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[#232923]">Amenities</h2>
              <div className="flex flex-wrap gap-2">
                {room.amenities.map((a) => (
                  <span
                    key={a.id}
                    className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE] px-2.5 py-1 text-xs text-[#232923]"
                  >
                    {a.name}
                  </span>
                ))}
              </div>
            </div>
          )}
          {gallery.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-sm font-semibold text-[#232923]">Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {gallery.map((g, i) => (
                  <div
                    key={`${g.id}-${i}`}
                    className="aspect-[4/3] overflow-hidden rounded-[4px] bg-[#F8F5EE]"
                  >
                    <img
                      src={g.url}
                      alt={g.alt}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </article>
    </div>
  );
}

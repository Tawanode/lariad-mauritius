"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, RotateCcw } from "lucide-react";
import type { AdminCmsRevisionItem } from "@/lib/admin/cms-types";
import type { CmsSectionPayload } from "@/types/cms";
import { SECTION_REGISTRY_META } from "@/lib/cms/registry";
import { restoreCmsRevisionAction } from "@/app/(admin)/admin/pages/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import {
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

function summarizeDiff(
  revSections: CmsSectionPayload[],
  liveSections: CmsSectionPayload[]
): string[] {
  const notes: string[] = [];
  if (revSections.length !== liveSections.length) {
    notes.push(`${revSections.length} sections vs ${liveSections.length} currently live`);
  }
  const max = Math.max(revSections.length, liveSections.length);
  for (let i = 0; i < max; i += 1) {
    const a = revSections[i];
    const b = liveSections[i];
    if (!a || !b) continue;
    if (a.sectionType !== b.sectionType) {
      notes.push(`Position ${i + 1}: ${a.sectionType} vs live ${b.sectionType}`);
    } else if (
      String(a.content?.heading ?? "") !== String(b.content?.heading ?? "")
    ) {
      notes.push(
        `${SECTION_REGISTRY_META[a.sectionType]?.label ?? a.sectionType} heading differs`
      );
    }
  }
  return notes.length > 0 ? notes.slice(0, 5) : ["Matches current live snapshot"];
}

export function PageRevisionsClient({
  pageId,
  pageTitle,
  publishedSnapshot,
  revisions,
}: {
  pageId: string;
  pageTitle: string;
  publishedSnapshot: CmsSectionPayload[];
  revisions: AdminCmsRevisionItem[];
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);

  const handleRestore = async (rev: AdminCmsRevisionItem) => {
    if (
      !window.confirm(
        `Restore Version ${rev.versionNumber} into a new draft? Historical snapshots and the currently live page remain untouched until you publish.`
      )
    ) {
      return;
    }
    setBusyId(rev.id);
    const res = await restoreCmsRevisionAction(pageId, rev.id);
    setBusyId(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Restore failed", description: res.error });
      return;
    }
    pushToast({
      tone: "success",
      title: `Version ${res.data.restoredVersionNumber} restored to draft`,
      description: "Review and publish from the page editor to make it live.",
    });
    router.push(`/admin/pages/${pageId}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Website Pages", href: "/admin/pages" },
          { label: pageTitle, href: `/admin/pages/${pageId}` },
          { label: "Revisions" },
        ]}
        title={`Revision History: ${pageTitle}`}
        subtitle="Immutable snapshots recorded on each publication. Restoring creates a new editable draft without deleting history."
        actions={
          <Link href={`/admin/pages/${pageId}`} className={adminSecondaryBtnClass}>
            Back to Editor
          </Link>
        }
      />

      <div className="space-y-3">
        {revisions.length === 0 ? (
          <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-8 text-center text-sm text-[#62685F]">
            No published revisions exist for this page yet.
          </div>
        ) : (
          revisions.map((rev, idx) => {
            const diffNotes = summarizeDiff(rev.snapshot, publishedSnapshot);
            const isExpanded = compareId === rev.id;
            return (
              <article
                key={rev.id}
                className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-[#232923]">
                        Version {rev.versionNumber}
                      </h2>
                      {idx === 0 && (
                        <span className="rounded bg-[#263E32]/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#263E32]">
                          Latest
                        </span>
                      )}
                      <span className="rounded bg-[#F8F5EE] px-2 py-0.5 text-[10px] uppercase text-[#62685F]">
                        {rev.locale}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#62685F]">
                      {new Date(rev.createdAt).toLocaleString("en-GB")}
                      {rev.publishedByEmail ? ` · by ${rev.publishedByEmail}` : ""}
                      {rev.changeSummary ? ` · “${rev.changeSummary}”` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCompareId(isExpanded ? null : rev.id)}
                      className={adminSecondaryBtnClass}
                    >
                      {isExpanded ? "Hide Changes" : "Compare to Live"}
                    </button>
                    <Link
                      href={`/admin/pages/${pageId}/preview?revisionId=${rev.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={adminSecondaryBtnClass}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === rev.id}
                      onClick={() => handleRestore(rev)}
                      className={adminPrimaryBtnClass}
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{busyId === rev.id ? "Restoring…" : "Restore to Draft"}</span>
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="rounded-[4px] border border-[#E6D4B7]/70 bg-[#F8F5EE] p-4 space-y-1.5 text-xs text-[#232923]">
                    <p className="font-semibold">Comparison vs. Current Live Snapshot</p>
                    <ul className="list-disc pl-4 space-y-1 text-[#62685F]">
                      {diffNotes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}

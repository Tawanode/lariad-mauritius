"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Star, Pencil, Archive, Send, Save, X } from "lucide-react";
import type { AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminReviewRow } from "@/lib/admin/phase3b-types";
import { saveReviewAction, setReviewStatusAction } from "@/app/(admin)/admin/reviews/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { useToast } from "@/components/admin/ui/ToastProvider";
import {
  FormField,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";

export function ReviewsClient({
  initialReviews,
  properties,
  canPublish,
}: {
  initialReviews: AdminReviewRow[];
  properties: AdminPropertyListItem[];
  canPublish: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [editing, setEditing] = useState<AdminReviewRow | "new" | null>(null);
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [sourceLabel, setSourceLabel] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [reviewDate, setReviewDate] = useState("");
  const [rating, setRating] = useState("");
  const [quote, setQuote] = useState("");
  const [language, setLanguage] = useState<"en" | "fr">("en");
  const [isFeatured, setIsFeatured] = useState(false);
  const [busy, setBusy] = useState(false);

  const openNew = () => {
    setEditing("new");
    setPropertyId(properties[0]?.id ?? "");
    setTitle("");
    setAuthorName("");
    setSourceLabel("");
    setSourceUrl("");
    setReviewDate("");
    setRating("");
    setQuote("");
    setLanguage("en");
    setIsFeatured(false);
  };

  const openEdit = (r: AdminReviewRow) => {
    setEditing(r);
    setPropertyId(r.propertyId ?? properties[0]?.id ?? "");
    setTitle(r.title ?? "");
    setAuthorName(r.authorName ?? "");
    setSourceLabel(r.sourceLabel ?? "");
    setSourceUrl(r.sourceUrl ?? "");
    setReviewDate(r.reviewDate ?? "");
    setRating(r.rating !== null ? String(r.rating) : "");
    setQuote(r.quote);
    setLanguage(r.language);
    setIsFeatured(r.isFeatured);
  };

  const handleSave = async (publishNow: boolean) => {
    setBusy(true);
    const res = await saveReviewAction(
      editing === "new" ? null : (editing as AdminReviewRow).id,
      {
        propertyId: propertyId || null,
        title: title.trim() || null,
        authorName: authorName.trim() || null,
        sourceLabel: sourceLabel.trim() || null,
        sourceUrl: sourceUrl.trim() || null,
        reviewDate: reviewDate || null,
        quote: quote.trim(),
        rating: rating === "" ? null : Number(rating),
        language,
        isFeatured,
        sortOrder: editing === "new" ? initialReviews.length : (editing as AdminReviewRow).sortOrder,
      },
      publishNow
    );
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: publishNow ? "Review published" : "Review draft saved" });
    setEditing(null);
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Reviews" }]}
        title="Guest Reviews & Themes"
        subtitle="Only publish verified, approved guest testimonials. Never fabricate ratings or quotes."
        actions={
          <button type="button" onClick={openNew} className={adminPrimaryBtnClass}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Review</span>
          </button>
        }
      />

      {editing && (
        <div className="rounded-[6px] border border-[#263E32]/30 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#232923]">
              {editing === "new" ? "New Verified Review" : "Edit Review"}
            </h2>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-[#62685F]">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <FormField label="Property" required>
              <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className={adminSelectClass}>
                {properties.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </FormField>
            <FormField label="Guest / Attribution">
              <input value={authorName} onChange={(e) => setAuthorName(e.target.value)} placeholder="Approved display name" className={adminInputClass} />
            </FormField>
            <FormField label="Theme / Title">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={adminInputClass} />
            </FormField>
            <FormField label="Source Platform">
              <input value={sourceLabel} onChange={(e) => setSourceLabel(e.target.value)} placeholder="e.g., Booking.com, Google" className={adminInputClass} />
            </FormField>
            <FormField label="Source URL (HTTPS)">
              <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} placeholder="https://…" className={adminInputClass} />
            </FormField>
            <div className="grid grid-cols-3 gap-2">
              <FormField label="Rating (0–10)">
                <input type="number" step="0.1" min={0} max={10} value={rating} onChange={(e) => setRating(e.target.value)} className={adminInputClass} />
              </FormField>
              <FormField label="Date">
                <input type="date" value={reviewDate} onChange={(e) => setReviewDate(e.target.value)} className={adminInputClass} />
              </FormField>
              <FormField label="Lang">
                <select value={language} onChange={(e) => setLanguage(e.target.value as "en" | "fr")} className={adminSelectClass}>
                  <option value="en">EN</option>
                  <option value="fr">FR</option>
                </select>
              </FormField>
            </div>
          </div>
          <FormField label="Verified Review Text" required>
            <textarea rows={3} value={quote} onChange={(e) => setQuote(e.target.value)} className={adminTextareaClass} />
          </FormField>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} className="accent-[#263E32]" />
              Featured review
            </label>
            <div className="flex gap-2">
              <button type="button" disabled={busy} onClick={() => void handleSave(false)} className={adminSecondaryBtnClass}>
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Draft</span>
              </button>
              {canPublish && (
                <button type="button" disabled={busy} onClick={() => void handleSave(true)} className={adminPrimaryBtnClass}>
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Publish</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {initialReviews.length === 0 ? (
        <EmptyState icon={Star} title="No reviews yet" description="Add verified guest reviews when approved for publication." />
      ) : (
        <div className="space-y-3">
          {initialReviews.map((r) => (
            <div key={r.id} className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#232923]">
                    {r.title || r.authorName || "Guest Highlight"}
                  </p>
                  <p className="text-xs text-[#62685F]">
                    {[
                      r.propertyName,
                      r.sourceLabel,
                      r.rating !== null
                        ? `${r.rating}${r.rating <= 5 && /google/i.test(r.sourceLabel ?? "") ? "/5" : "/10"}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge status={r.status} />
                  {r.hasUnpublishedChanges && r.status === "published" && (
                    <StatusBadge status="unpublished_changes" label="Draft Pending" />
                  )}
                  <button type="button" onClick={() => openEdit(r)} className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer" title="Edit">
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {canPublish && r.status !== "archived" && (
                    <button
                      type="button"
                      onClick={async () => {
                        await setReviewStatusAction(r.id, "archived");
                        router.refresh();
                      }}
                      className="p-1.5 text-[#62685F] hover:text-[#9E3A2A] rounded cursor-pointer"
                      title="Archive"
                    >
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              <p className="text-sm text-[#232923] leading-[1.55]">&ldquo;{r.quote}&rdquo;</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

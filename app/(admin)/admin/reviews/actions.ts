"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import {
  canAccessProperty,
  canMutateContent,
  canPublishContent,
} from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { reviewInputSchema } from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateReviewPaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/reviews");
  revalidatePath("/");
  revalidatePath("/properties");
}

export async function saveReviewAction(
  reviewId: string | null,
  input: unknown,
  publishNow: boolean
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to manage reviews." };
  }
  const parsed = reviewInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid review." };
  const d = parsed.data;
  if (!d.propertyId && sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Select an assigned property for this review." };
  }
  if (
    d.propertyId &&
    !canAccessProperty(sr.session.profile.role, sr.session.assignedPropertyIds, d.propertyId)
  ) {
    return { ok: false, error: "Not authorized for this property." };
  }
  if (publishNow && !canPublishContent(sr.session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }
  const supabase = await createSupabaseServerClient();

  if (!reviewId) {
    const { data, error } = await supabase
      .from("reviews")
      .insert({
        property_id: d.propertyId,
        title: d.title,
        author_name: d.authorName,
        source_label: d.sourceLabel,
        source_url: d.sourceUrl,
        review_date: d.reviewDate,
        quote: d.quote,
        rating: d.rating,
        language: d.language,
        is_featured: d.isFeatured,
        sort_order: d.sortOrder,
        status: publishNow ? "published" : "draft",
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.message ?? "Failed to create review." };
    await writeActivityLog({
      actorId: sr.session.userId,
      action: publishNow ? "review_published" : "review_created",
      entityType: "review",
      entityId: data.id,
      propertyId: d.propertyId,
    }).catch(() => {});
    revalidateReviewPaths();
    return { ok: true, data: { id: data.id } };
  }

  if (publishNow) {
    const { error } = await supabase
      .from("reviews")
      .update({
        property_id: d.propertyId,
        title: d.title,
        author_name: d.authorName,
        source_label: d.sourceLabel,
        source_url: d.sourceUrl,
        review_date: d.reviewDate,
        quote: d.quote,
        rating: d.rating,
        language: d.language,
        is_featured: d.isFeatured,
        sort_order: d.sortOrder,
        status: "published",
      })
      .eq("id", reviewId);
    if (error) return { ok: false, error: error.message };
    await supabase
      .from("content_drafts")
      .update({ has_unpublished_changes: false })
      .eq("entity_type", "review")
      .eq("entity_key", reviewId);
    await writeActivityLog({
      actorId: sr.session.userId,
      action: "review_published",
      entityType: "review",
      entityId: reviewId,
      propertyId: d.propertyId,
    }).catch(() => {});
  } else {
    const { error } = await supabase.from("content_drafts").upsert(
      {
        entity_type: "review",
        entity_key: reviewId,
        property_id: d.propertyId,
        draft_payload: d,
        has_unpublished_changes: true,
        updated_by: sr.session.userId,
      },
      { onConflict: "entity_type,entity_key" }
    );
    if (error) return { ok: false, error: error.message };
  }

  revalidateReviewPaths();
  return { ok: true, data: { id: reviewId } };
}

export async function setReviewStatusAction(
  reviewId: string,
  status: "draft" | "published" | "archived"
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canPublishContent(sr.session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("reviews").update({ status }).eq("id", reviewId);
  if (error) return { ok: false, error: error.message };
  revalidateReviewPaths();
  return { ok: true };
}

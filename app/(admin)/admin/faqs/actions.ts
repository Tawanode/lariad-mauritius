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
import { faqInputSchema } from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateFaqPaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/faqs");
  revalidatePath("/");
  revalidatePath("/rooms");
  revalidatePath("/experiences");
  revalidatePath("/contact");
  revalidatePath("/properties");
}

export async function saveFaqAction(
  faqId: string | null,
  input: unknown,
  publishNow: boolean
): Promise<ActionResult<{ id: string }>> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to manage FAQs." };
  }
  const parsed = faqInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid FAQ." };
  const d = parsed.data;
  if (!d.propertyId && sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can manage global FAQs." };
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

  // Duplicate question warning check inside same scope
  let dupQuery = supabase
    .from("faqs")
    .select("id")
    .eq("page_scope", d.pageScope)
    .ilike("question", d.question);
  if (faqId) dupQuery = dupQuery.neq("id", faqId);
  const { data: dupRow } = await dupQuery.maybeSingle();
  if (dupRow) {
    return { ok: false, error: "An FAQ with this exact question already exists for this page scope." };
  }

  if (!faqId) {
    const { data, error } = await supabase
      .from("faqs")
      .insert({
        property_id: d.propertyId,
        room_category_id: d.roomCategoryId,
        page_scope: d.pageScope,
        category: d.category,
        question: d.question,
        answer: d.answer,
        cta_label: d.ctaLabel,
        cta_href: d.ctaHref,
        language: d.language,
        sort_order: d.sortOrder,
        status: publishNow ? "published" : "draft",
      })
      .select("id")
      .single();
    if (error || !data) return { ok: false, error: error?.message ?? "Failed to create FAQ." };
    await writeActivityLog({
      actorId: sr.session.userId,
      action: publishNow ? "faq_published" : "faq_created",
      entityType: "faq",
      entityId: data.id,
      propertyId: d.propertyId,
    }).catch(() => {});
    revalidateFaqPaths();
    return { ok: true, data: { id: data.id } };
  }

  if (publishNow) {
    const { error } = await supabase
      .from("faqs")
      .update({
        property_id: d.propertyId,
        room_category_id: d.roomCategoryId,
        page_scope: d.pageScope,
        category: d.category,
        question: d.question,
        answer: d.answer,
        cta_label: d.ctaLabel,
        cta_href: d.ctaHref,
        language: d.language,
        sort_order: d.sortOrder,
        status: "published",
      })
      .eq("id", faqId);
    if (error) return { ok: false, error: error.message };
    await supabase
      .from("content_drafts")
      .update({ has_unpublished_changes: false })
      .eq("entity_type", "faq")
      .eq("entity_key", faqId);
  } else {
    const { error } = await supabase.from("content_drafts").upsert(
      {
        entity_type: "faq",
        entity_key: faqId,
        property_id: d.propertyId,
        draft_payload: d,
        has_unpublished_changes: true,
        updated_by: sr.session.userId,
      },
      { onConflict: "entity_type,entity_key" }
    );
    if (error) return { ok: false, error: error.message };
  }

  await writeActivityLog({
    actorId: sr.session.userId,
    action: publishNow ? "faq_published" : "faq_draft_saved",
    entityType: "faq",
    entityId: faqId,
    propertyId: d.propertyId,
  }).catch(() => {});
  revalidateFaqPaths();
  return { ok: true, data: { id: faqId } };
}

export async function setFaqStatusAction(
  faqId: string,
  status: "draft" | "published" | "archived"
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canPublishContent(sr.session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("faqs").update({ status }).eq("id", faqId);
  if (error) return { ok: false, error: error.message };
  revalidateFaqPaths();
  return { ok: true };
}

export async function reorderFaqsAction(orderedIds: string[]): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to reorder FAQs." };
  }
  const supabase = await createSupabaseServerClient();
  await Promise.all(
    orderedIds.map((id, idx) =>
      supabase.from("faqs").update({ sort_order: idx }).eq("id", id)
    )
  );
  revalidateFaqPaths();
  return { ok: true };
}

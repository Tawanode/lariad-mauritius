"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAdminSession } from "@/lib/auth/session";
import { canMutateContent, canPublishContent } from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { promoteMediaAssetToPublic } from "@/lib/admin/media-service";
import {
  seoRecordInputSchema,
  slugRedirectInputSchema,
} from "@/lib/admin/phase3b-validation";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

function revalidateSeoPaths() {
  invalidatePublishedContent();
  revalidatePath("/admin/seo");
  revalidatePath("/");
  revalidatePath("/properties");
  revalidatePath("/rooms");
  revalidatePath("/experiences");
  revalidatePath("/gallery");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");
}

export async function saveSeoRecordAction(
  input: unknown,
  publishNow: boolean
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (!canMutateContent(sr.session.profile.role)) {
    return { ok: false, error: "Not authorized to edit SEO metadata." };
  }
  if (publishNow && !canPublishContent(sr.session.profile)) {
    return { ok: false, error: "Publishing permission is required to publish SEO." };
  }

  const parsed = seoRecordInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid SEO input." };
  const d = parsed.data;

  const supabase = await createSupabaseServerClient();

  const ogMediaId = d.ogMediaId;
  if (publishNow && ogMediaId) {
    try {
      await promoteMediaAssetToPublic(supabase, sr.session, ogMediaId);
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Failed to publish OG image.",
      };
    }
  }

  const rowPayload: Record<string, unknown> = {
    entity_type: d.entityType,
    entity_id: d.entityId,
    locale: d.locale,
    draft_title: d.draftTitle,
    draft_description: d.draftDescription,
    draft_og_title: d.draftOgTitle,
    draft_og_description: d.draftOgDescription,
    canonical_path: d.canonicalPath,
    og_media_id: ogMediaId,
    noindex: d.noindex,
  };

  if (publishNow) {
    rowPayload.published_title = d.draftTitle;
    rowPayload.published_description = d.draftDescription;
    rowPayload.published_og_title = d.draftOgTitle;
    rowPayload.published_og_description = d.draftOgDescription;
    rowPayload.status = "published";
  }

  const { error } = await supabase
    .from("seo_metadata")
    .upsert(rowPayload, { onConflict: "entity_type,entity_id,locale" });

  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: sr.session.userId,
    action: publishNow ? "seo_published" : "seo_draft_saved",
    entityType: "seo_metadata",
    entityId: d.entityId,
    metadata: { entity_type: d.entityType, locale: d.locale },
  }).catch(() => {});

  revalidateSeoPaths();
  return { ok: true };
}

export async function createSlugRedirectAction(input: unknown): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can manage URL redirects." };
  }
  const parsed = slugRedirectInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid redirect." };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("slug_redirects").upsert(
    {
      source_path: parsed.data.sourcePath,
      destination_path: parsed.data.destinationPath,
      status_code: parsed.data.statusCode,
      is_active: parsed.data.isActive,
    },
    { onConflict: "source_path" }
  );
  if (error) return { ok: false, error: error.message };
  await writeActivityLog({
    actorId: sr.session.userId,
    action: "slug_redirect_saved",
    entityType: "slug_redirect",
    metadata: {
      source_path: parsed.data.sourcePath,
      destination_path: parsed.data.destinationPath,
    },
  }).catch(() => {});
  revalidateSeoPaths();
  return { ok: true };
}

export async function toggleSlugRedirectAction(
  redirectId: string,
  isActive: boolean
): Promise<ActionResult> {
  const sr = await getAdminSession();
  if (sr.status !== "authenticated") return { ok: false, error: "Authentication required." };
  if (sr.session.profile.role !== "super_admin") {
    return { ok: false, error: "Only Super Admins can modify redirects." };
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("slug_redirects")
    .update({ is_active: isActive })
    .eq("id", redirectId);
  if (error) return { ok: false, error: error.message };
  revalidateSeoPaths();
  return { ok: true };
}

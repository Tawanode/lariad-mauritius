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
import {
  mediaMetadataSchema,
  uuidSchema,
  type MediaMetadataInput,
} from "@/lib/admin/validation";
import {
  getMediaAssetUsage,
  promoteMediaAssetToPublic,
  safeDeleteMediaAsset,
} from "@/lib/admin/media-service";
import type { MediaUsageEntry } from "@/lib/admin/types";
import type { ActionResult } from "@/app/(admin)/admin/properties/actions";

export async function getMediaUsageAction(
  mediaAssetId: string
): Promise<ActionResult<MediaUsageEntry[]>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  if (!uuidSchema.safeParse(mediaAssetId).success) {
    return { ok: false, error: "Invalid media identifier." };
  }
  const supabase = await createSupabaseServerClient();
  const usage = await getMediaAssetUsage(supabase, mediaAssetId);
  return { ok: true, data: usage };
}

export async function updateMediaMetadataAction(
  mediaAssetId: string,
  input: MediaMetadataInput
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canMutateContent(session.profile.role)) {
    return { ok: false, error: "Your role cannot modify media metadata." };
  }

  const parsed = mediaMetadataSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid metadata." };
  }

  const supabase = await createSupabaseServerClient();
  const { data: asset } = await supabase
    .from("media_assets")
    .select("id, property_id")
    .eq("id", mediaAssetId)
    .maybeSingle();

  if (!asset) return { ok: false, error: "Media asset not found." };
  if (
    asset.property_id &&
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      asset.property_id,
      session.profile.isActive
    )
  ) {
    return { ok: false, error: "Not authorized for this media asset." };
  }

  const { error } = await supabase
    .from("media_assets")
    .update({
      alt_text: parsed.data.altText,
      caption: parsed.data.caption,
      focal_point: parsed.data.focalPoint ?? null,
    })
    .eq("id", mediaAssetId);

  if (error) return { ok: false, error: error.message };

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "media_metadata_updated",
      entityType: "media_asset",
      entityId: mediaAssetId,
      propertyId: asset.property_id,
      metadata: { has_alt_text: Boolean(parsed.data.altText) },
    });
  } catch {
    // non-blocking
  }

  invalidatePublishedContent();
  revalidatePath("/admin/media");
  revalidatePath("/gallery");
  return { ok: true };
}

export async function publishMediaAssetAction(
  mediaAssetId: string
): Promise<ActionResult<{ publicUrl: string }>> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canPublishContent(session.profile)) {
    return { ok: false, error: "Publishing permission is required." };
  }

  const supabase = await createSupabaseServerClient();
  try {
    const promoted = await promoteMediaAssetToPublic(
      supabase,
      session,
      mediaAssetId
    );
    try {
      await writeActivityLog({
        actorId: session.userId,
        action: "media_published",
        entityType: "media_asset",
        entityId: mediaAssetId,
      });
    } catch {
      // non-blocking
    }
    invalidatePublishedContent();
    revalidatePath("/admin/media");
    return { ok: true, data: { publicUrl: promoted.publicUrl } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to publish media asset.",
    };
  }
}

export async function deleteMediaAssetAction(
  mediaAssetId: string
): Promise<ActionResult> {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return { ok: false, error: "Authentication required." };
  }
  const { session } = sessionResult;

  if (!canMutateContent(session.profile.role)) {
    return { ok: false, error: "Your role cannot delete media assets." };
  }

  const supabase = await createSupabaseServerClient();
  try {
    await safeDeleteMediaAsset(supabase, session, mediaAssetId);
    try {
      await writeActivityLog({
        actorId: session.userId,
        action: "media_deleted",
        entityType: "media_asset",
        entityId: mediaAssetId,
      });
    } catch {
      // non-blocking
    }
    invalidatePublishedContent();
    revalidatePath("/admin/media");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to delete media asset.",
    };
  }
}

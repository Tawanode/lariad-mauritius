import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { resolvePublicMediaUrl } from "@/lib/media/resolve";
import { canAccessProperty, canPublishContent } from "@/lib/auth/roles";
import type { AdminSession } from "@/types/auth";
import type { AdminMediaAssetItem, MediaUsageEntry } from "./types";
import { sanitizeFilename } from "./validation";

export type RawMediaRow = {
  id: string;
  property_id: string | null;
  room_category_id: string | null;
  source_type: "supabase_storage" | "local_static";
  visibility: "private_draft" | "public_published" | "admin_export";
  storage_bucket: string | null;
  storage_path: string;
  public_url: string | null;
  mime_type: string;
  size_bytes: number;
  width: number | null;
  height: number | null;
  alt_text: string;
  caption: string | null;
  focal_point: { x?: number; y?: number } | null;
  created_at: string;
  updated_at: string;
};

export function normalizeFocalPoint(
  raw: { x?: number; y?: number } | null | undefined
): { x: number; y: number } | null {
  if (!raw || typeof raw.x !== "number" || typeof raw.y !== "number") {
    return null;
  }
  return { x: raw.x, y: raw.y };
}

/**
 * Resolves safe preview URLs for media assets:
 * - `local_static` & `public_published`: resolved public URL
 * - `private_draft`: short-lived signed URL via authenticated Supabase client
 */
export async function attachSignedPreviewUrls(
  supabase: SupabaseClient,
  rows: RawMediaRow[],
  options?: {
    propertyNames?: Map<string, string>;
    roomNames?: Map<string, string>;
    usageCounts?: Map<string, number>;
  }
): Promise<AdminMediaAssetItem[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  const privatePaths = rows
    .filter(
      (r) =>
        r.source_type === "supabase_storage" &&
        r.visibility === "private_draft" &&
        r.storage_bucket === "private-draft-media"
    )
    .map((r) => r.storage_path);

  const signedMap = new Map<string, string>();
  if (privatePaths.length > 0) {
    const { data: signedList } = await supabase.storage
      .from("private-draft-media")
      .createSignedUrls(privatePaths, 60 * 30); // 30-min authenticated preview

    if (Array.isArray(signedList)) {
      for (const entry of signedList) {
        if (entry.path && entry.signedUrl) {
          signedMap.set(entry.path, entry.signedUrl);
        }
      }
    }
  }

  return rows.map((row) => {
    let previewUrl: string | null = null;
    if (row.visibility === "public_published") {
      previewUrl = resolvePublicMediaUrl(
        {
          source_type: row.source_type,
          visibility: row.visibility,
          storage_bucket: row.storage_bucket,
          storage_path: row.storage_path,
          public_url: row.public_url,
        },
        supabaseUrl
      );
    } else if (row.visibility === "private_draft") {
      previewUrl = signedMap.get(row.storage_path) ?? null;
    }

    return {
      id: row.id,
      propertyId: row.property_id,
      propertyName: row.property_id
        ? options?.propertyNames?.get(row.property_id) ?? null
        : null,
      roomCategoryId: row.room_category_id,
      roomCategoryName: row.room_category_id
        ? options?.roomNames?.get(row.room_category_id) ?? null
        : null,
      sourceType: row.source_type,
      visibility: row.visibility,
      storageBucket: row.storage_bucket,
      storagePath: row.storage_path,
      previewUrl,
      publicUrl:
        row.visibility === "public_published"
          ? resolvePublicMediaUrl(
              {
                source_type: row.source_type,
                visibility: row.visibility,
                storage_bucket: row.storage_bucket,
                storage_path: row.storage_path,
                public_url: row.public_url,
              },
              supabaseUrl
            )
          : null,
      mimeType: row.mime_type,
      sizeBytes: Number(row.size_bytes ?? 0),
      width: row.width,
      height: row.height,
      altText: row.alt_text ?? "",
      caption: row.caption ?? null,
      focalPoint: normalizeFocalPoint(row.focal_point),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      usageCount: options?.usageCounts?.get(row.id),
    };
  });
}

/**
 * Collects all live & published references to a media asset so deletion
 * protection and usage inspection are accurate and transparent.
 */
export async function getMediaAssetUsage(
  supabase: SupabaseClient,
  mediaAssetId: string
): Promise<MediaUsageEntry[]> {
  const [refsRes, propsRes, roomsRes, galleryRes, expRes, seoRes] =
    await Promise.all([
      supabase
        .from("media_references")
        .select("entity_type, entity_id, field_name, is_published")
        .eq("media_asset_id", mediaAssetId),
      supabase
        .from("properties")
        .select("id, name, status, hero_media_id, og_media_id")
        .or(`hero_media_id.eq.${mediaAssetId},og_media_id.eq.${mediaAssetId}`),
      supabase
        .from("room_categories")
        .select("id, name, status, hero_media_id")
        .eq("hero_media_id", mediaAssetId),
      supabase
        .from("gallery_items")
        .select("id, caption, status, property_id, room_category_id")
        .eq("media_asset_id", mediaAssetId),
      supabase
        .from("experiences")
        .select("id, title, status")
        .eq("media_asset_id", mediaAssetId),
      supabase
        .from("seo_metadata")
        .select("id, entity_type, entity_id, status")
        .eq("og_media_id", mediaAssetId),
    ]);

  const entries: MediaUsageEntry[] = [];
  const seen = new Set<string>();
  const push = (entry: MediaUsageEntry) => {
    const key = `${entry.entityType}:${entry.entityId}:${entry.fieldName}`;
    if (seen.has(key)) return;
    seen.add(key);
    entries.push(entry);
  };

  for (const p of propsRes.data ?? []) {
    if (p.hero_media_id === mediaAssetId) {
      push({
        entityType: "property",
        entityId: p.id,
        label: `Property: ${p.name}`,
        fieldName: "hero_media_id",
        isPublished: p.status === "published",
      });
    }
    if (p.og_media_id === mediaAssetId) {
      push({
        entityType: "property",
        entityId: p.id,
        label: `Property: ${p.name}`,
        fieldName: "og_media_id",
        isPublished: p.status === "published",
      });
    }
  }

  for (const rc of roomsRes.data ?? []) {
    push({
      entityType: "room_category",
      entityId: rc.id,
      label: `Room: ${rc.name}`,
      fieldName: "hero_media_id",
      isPublished: rc.status === "published",
    });
  }

  for (const gi of galleryRes.data ?? []) {
    push({
      entityType: "gallery_item",
      entityId: gi.id,
      label: gi.caption ? `Gallery: ${gi.caption}` : "Gallery item",
      fieldName: "media_asset_id",
      isPublished: gi.status === "published",
    });
  }

  for (const exp of expRes.data ?? []) {
    push({
      entityType: "experience",
      entityId: exp.id,
      label: `Experience: ${exp.title}`,
      fieldName: "media_asset_id",
      isPublished: exp.status === "published",
    });
  }

  for (const seo of seoRes.data ?? []) {
    push({
      entityType: "seo_metadata",
      entityId: seo.id,
      label: `SEO metadata (${seo.entity_type})`,
      fieldName: "og_media_id",
      isPublished: seo.status === "published",
    });
  }

  for (const ref of refsRes.data ?? []) {
    push({
      entityType: ref.entity_type,
      entityId: ref.entity_id,
      label: `${ref.entity_type} reference`,
      fieldName: ref.field_name,
      isPublished: Boolean(ref.is_published),
    });
  }

  return entries;
}

/**
 * Promotes a private draft media asset into `public-media` at a NEW unique path
 * (never overwriting existing published files), updates the database record,
 * and cleans up the old private file best-effort.
 * Uses the caller's authenticated RLS-enforced Supabase client.
 */
export async function promoteMediaAssetToPublic(
  supabase: SupabaseClient,
  session: AdminSession,
  mediaAssetId: string
): Promise<{ id: string; publicUrl: string }> {
  if (!canPublishContent(session.profile)) {
    throw new Error("You do not have permission to publish media assets.");
  }

  const { data: asset, error: fetchError } = await supabase
    .from("media_assets")
    .select(
      "id, property_id, source_type, visibility, storage_bucket, storage_path, public_url, mime_type"
    )
    .eq("id", mediaAssetId)
    .maybeSingle();

  if (fetchError || !asset) {
    throw new Error("Media asset not found or inaccessible.");
  }

  if (
    asset.property_id &&
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      asset.property_id,
      session.profile.isActive
    )
  ) {
    throw new Error("You do not have access to this media asset's property.");
  }

  if (asset.source_type === "local_static" || asset.visibility === "public_published") {
    const resolved = resolvePublicMediaUrl(
      asset,
      process.env.NEXT_PUBLIC_SUPABASE_URL
    );
    if (!resolved) {
      throw new Error("Unable to resolve public URL for media asset.");
    }
    return { id: asset.id, publicUrl: resolved };
  }

  if (!asset.property_id) {
    throw new Error("Media asset must belong to a property before publishing.");
  }

  const oldPath = asset.storage_path;
  const filenamePart = oldPath.split("/").pop() ?? "image.webp";
  const safeName = sanitizeFilename(filenamePart);
  const newPath = `properties/${asset.property_id}/${crypto.randomUUID()}-${safeName}`;

  const { data: fileBlob, error: downloadError } = await supabase.storage
    .from("private-draft-media")
    .download(oldPath);

  if (downloadError || !fileBlob) {
    throw new Error("Failed to read private draft file for publication.");
  }

  const bytes = await fileBlob.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from("public-media")
    .upload(newPath, bytes, {
      contentType: asset.mime_type,
      upsert: false,
      cacheControl: "31536000",
    });

  if (uploadError) {
    throw new Error(`Failed to upload published media: ${uploadError.message}`);
  }

  const { data: publicUrlData } = supabase.storage
    .from("public-media")
    .getPublicUrl(newPath);
  const publicUrl = publicUrlData.publicUrl;

  const { error: updateError } = await supabase
    .from("media_assets")
    .update({
      visibility: "public_published",
      storage_bucket: "public-media",
      storage_path: newPath,
      public_url: publicUrl,
    })
    .eq("id", asset.id);

  if (updateError) {
    // Roll back newly uploaded public object if DB update fails
    await supabase.storage.from("public-media").remove([newPath]);
    throw new Error(`Failed to promote media metadata: ${updateError.message}`);
  }

  // Best-effort cleanup of old private object after DB row points to public path
  await supabase.storage.from("private-draft-media").remove([oldPath]);

  return { id: asset.id, publicUrl };
}

/**
 * Safely deletes a media asset only when:
 * - It is NOT a repository `local_static` asset
 * - It is NOT referenced by any published content or FK
 * Deletes the DB record first so triggers & RLS enforce protection, then removes
 * the backing Storage object using the authenticated client.
 */
export async function safeDeleteMediaAsset(
  supabase: SupabaseClient,
  session: AdminSession,
  mediaAssetId: string
): Promise<{ deletedId: string }> {
  const { data: asset, error: fetchError } = await supabase
    .from("media_assets")
    .select(
      "id, property_id, source_type, visibility, storage_bucket, storage_path"
    )
    .eq("id", mediaAssetId)
    .maybeSingle();

  if (fetchError || !asset) {
    throw new Error("Media asset not found or inaccessible.");
  }

  if (asset.source_type === "local_static") {
    throw new Error(
      "Repository static assets cannot be deleted from the admin panel. Replace references with a newly uploaded image instead."
    );
  }

  if (
    asset.property_id &&
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      asset.property_id,
      session.profile.isActive
    )
  ) {
    throw new Error("Not authorized to delete media for this property.");
  }

  if (
    asset.visibility === "public_published" &&
    !canPublishContent(session.profile)
  ) {
    throw new Error("Publishing permission is required to delete public media.");
  }

  const usage = await getMediaAssetUsage(supabase, mediaAssetId);
  const blockingUsage = usage.filter((u) => u.isPublished);
  if (blockingUsage.length > 0) {
    throw new Error(
      `This image is currently used by ${blockingUsage.length} published item(s) and cannot be deleted.`
    );
  }
  if (usage.length > 0) {
    throw new Error(
      `Remove all ${usage.length} reference(s) to this image before deleting it.`
    );
  }

  const { error: deleteRowError } = await supabase
    .from("media_assets")
    .delete()
    .eq("id", mediaAssetId);

  if (deleteRowError) {
    throw new Error(deleteRowError.message);
  }

  if (asset.storage_bucket && asset.storage_path) {
    await supabase.storage
      .from(asset.storage_bucket)
      .remove([asset.storage_path]);
  }

  return { deletedId: mediaAssetId };
}

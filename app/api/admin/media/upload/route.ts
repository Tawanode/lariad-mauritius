import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { canAccessProperty, canMutateContent } from "@/lib/auth/roles";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { writeActivityLog } from "@/lib/auth/audit";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  detectImageMimeFromBytes,
  MAX_MEDIA_FILE_BYTES,
  sanitizeFilename,
  uuidSchema,
} from "@/lib/admin/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const sessionResult = await getAdminSession();
  if (sessionResult.status !== "authenticated") {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  const { session } = sessionResult;
  if (!canMutateContent(session.profile.role)) {
    return NextResponse.json(
      { error: "Your role does not allow uploading media." },
      { status: 403 }
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const file = formData.get("file");
  const propertyIdRaw = String(formData.get("propertyId") ?? "").trim();
  const roomCategoryIdRaw = String(formData.get("roomCategoryId") ?? "").trim();
  const altTextRaw = String(formData.get("altText") ?? "").trim().slice(0, 240);
  const captionRaw = String(formData.get("caption") ?? "").trim().slice(0, 240);
  const widthRaw = Number(formData.get("width") ?? "");
  const heightRaw = Number(formData.get("height") ?? "");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  const propertyParsed = uuidSchema.safeParse(propertyIdRaw);
  if (!propertyParsed.success) {
    return NextResponse.json(
      { error: "Please select a valid property before uploading." },
      { status: 400 }
    );
  }
  const propertyId = propertyParsed.data;

  if (
    !canAccessProperty(
      session.profile.role,
      session.assignedPropertyIds,
      propertyId,
      session.profile.isActive
    )
  ) {
    return NextResponse.json(
      { error: "You do not have permission to upload media for this property." },
      { status: 403 }
    );
  }

  let roomCategoryId: string | null = null;
  if (roomCategoryIdRaw) {
    const roomParsed = uuidSchema.safeParse(roomCategoryIdRaw);
    if (!roomParsed.success) {
      return NextResponse.json(
        { error: "Invalid accommodation category identifier." },
        { status: 400 }
      );
    }
    roomCategoryId = roomParsed.data;
  }

  if (file.size <= 0 || file.size > MAX_MEDIA_FILE_BYTES) {
    return NextResponse.json(
      {
        error: `Image must be between 1 byte and ${MAX_MEDIA_FILE_BYTES / (1024 * 1024)} MB.`,
      },
      { status: 400 }
    );
  }

  const declaredMime = file.type;
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      declaredMime as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return NextResponse.json(
      { error: "Unsupported format. Allowed: JPEG, PNG, WebP, AVIF." },
      { status: 400 }
    );
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const detectedMime = detectImageMimeFromBytes(bytes);

  if (!detectedMime) {
    return NextResponse.json(
      { error: "File contents do not match a valid image format." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();

  if (roomCategoryId) {
    const { data: roomRow } = await supabase
      .from("room_categories")
      .select("id, property_id")
      .eq("id", roomCategoryId)
      .maybeSingle();

    if (!roomRow || roomRow.property_id !== propertyId) {
      return NextResponse.json(
        { error: "Accommodation category does not belong to the selected property." },
        { status: 400 }
      );
    }
  }

  const safeName = sanitizeFilename(file.name);
  const storagePath = `properties/${propertyId}/${crypto.randomUUID()}-${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from("private-draft-media")
    .upload(storagePath, bytes, {
      contentType: detectedMime,
      upsert: false,
      cacheControl: "3600",
    });

  if (uploadError) {
    return NextResponse.json(
      { error: `Upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const width =
    Number.isFinite(widthRaw) && widthRaw > 0 && widthRaw <= 20000
      ? Math.round(widthRaw)
      : null;
  const height =
    Number.isFinite(heightRaw) && heightRaw > 0 && heightRaw <= 20000
      ? Math.round(heightRaw)
      : null;

  const { data: inserted, error: insertError } = await supabase
    .from("media_assets")
    .insert({
      property_id: propertyId,
      room_category_id: roomCategoryId,
      source_type: "supabase_storage",
      visibility: "private_draft",
      storage_bucket: "private-draft-media",
      storage_path: storagePath,
      public_url: null,
      mime_type: detectedMime,
      size_bytes: file.size,
      width,
      height,
      alt_text: altTextRaw,
      caption: captionRaw || null,
      uploaded_by: session.userId,
    })
    .select(
      "id, property_id, room_category_id, source_type, visibility, storage_bucket, storage_path, public_url, mime_type, size_bytes, width, height, alt_text, caption, focal_point, created_at, updated_at"
    )
    .single();

  if (insertError || !inserted) {
    await supabase.storage.from("private-draft-media").remove([storagePath]);
    return NextResponse.json(
      { error: `Failed to save media metadata: ${insertError?.message ?? "Unknown error"}` },
      { status: 500 }
    );
  }

  const { data: signed } = await supabase.storage
    .from("private-draft-media")
    .createSignedUrl(storagePath, 60 * 30);

  try {
    await writeActivityLog({
      actorId: session.userId,
      action: "media_uploaded",
      entityType: "media_asset",
      entityId: inserted.id,
      propertyId,
      metadata: {
        mime_type: detectedMime,
        size_bytes: file.size,
        visibility: "private_draft",
      },
    });
  } catch {
    // Do not fail upload response on secondary audit write issue
  }

  return NextResponse.json({
    asset: {
      id: inserted.id,
      propertyId: inserted.property_id,
      propertyName: null,
      roomCategoryId: inserted.room_category_id,
      roomCategoryName: null,
      sourceType: inserted.source_type,
      visibility: inserted.visibility,
      storageBucket: inserted.storage_bucket,
      storagePath: inserted.storage_path,
      previewUrl: signed?.signedUrl ?? null,
      publicUrl: null,
      mimeType: inserted.mime_type,
      sizeBytes: Number(inserted.size_bytes),
      width: inserted.width,
      height: inserted.height,
      altText: inserted.alt_text,
      caption: inserted.caption,
      focalPoint: null,
      createdAt: inserted.created_at,
      updatedAt: inserted.updated_at,
    },
  });
}

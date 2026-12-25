"use server";

import { invalidatePublishedContent } from "@/lib/cms/invalidate-published";
import { notifyIndexNowPaths } from "@/lib/seo/indexnow";
import { revalidatePath } from "next/cache";
import { requireAdminSession } from "@/lib/auth/session";
import { canPublishContent } from "@/lib/auth/roles";
import { writeActivityLog } from "@/lib/auth/audit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  baseSectionSchema,
  cmsPageCreateSchema,
  createDefaultSectionContent,
  isReservedPublicSlug,
  optionalUuidSchema,
  safeHrefSchema,
  uuidSchema,
} from "@/lib/cms/registry";
import type { CmsSectionPayload } from "@/types/cms";

type ActionResult<T = Record<string, unknown>> =
  | { ok: true; data: T }
  | { ok: false; error: string };

async function assertPageScope(pageId: string): Promise<
  | { ok: true; role: string; canPublish: boolean; userId: string; propertyId: string | null; slug: string; isSystemPage: boolean; draftVersion: number }
  | { ok: false; error: string }
> {
  const session = await requireAdminSession({ module: "pages" });
  const supabase = await createSupabaseServerClient();

  const { data: page, error } = await supabase
    .from("cms_pages")
    .select("id,slug,property_id,is_system_page,draft_version")
    .eq("id", pageId)
    .maybeSingle();

  if (error || !page) {
    return { ok: false, error: "Page not found or access denied." };
  }

  const row = page as Record<string, unknown>;
  const propertyId = (row.property_id as string | null) ?? null;
  const role = session.profile.role;

  if (role !== "super_admin") {
    if (!propertyId || !session.assignedPropertyIds.includes(propertyId)) {
      return { ok: false, error: "You do not have permission to manage this page." };
    }
  }

  return {
    ok: true,
    role,
    canPublish: canPublishContent(session.profile),
    userId: session.userId,
    propertyId,
    slug: String(row.slug),
    isSystemPage: Boolean(row.is_system_page),
    draftVersion: Number(row.draft_version ?? 1),
  };
}

export async function createCmsPageAction(input: {
  title: string;
  slug: string;
  pageType: "custom" | "property_detail_template" | "property_rooms_template" | "room_detail_template";
  propertyId?: string;
  roomCategoryId?: string;
  seoTitle?: string;
  seoDescription?: string;
}): Promise<ActionResult<{ id: string; slug: string }>> {
  const session = await requireAdminSession({ module: "pages" });
  const parsed = cmsPageCreateSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid page details." };
  }

  const { title, slug, pageType, propertyId, roomCategoryId, seoTitle, seoDescription } = parsed.data;
  if (session.profile.role !== "super_admin") {
    if (!propertyId || !session.assignedPropertyIds.includes(propertyId)) {
      return { ok: false, error: "Only Super Admins may create global pages or unassigned overrides." };
    }
  }
  if (pageType === "custom" && isReservedPublicSlug(slug)) {
    return { ok: false, error: `"${slug}" is a reserved route.` };
  }

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("cms_pages")
    .insert({
      title,
      slug,
      page_type: pageType,
      property_id: propertyId ?? null,
      room_category_id: roomCategoryId ?? null,
      status: "draft",
      is_system_page: false,
      draft_version: 1,
      has_unpublished_changes: true,
    })
    .select("id,slug")
    .single();

  if (error || !created) {
    return { ok: false, error: error?.message ?? "Failed to create page (slug may already exist)." };
  }

  const pageId = String((created as Record<string, unknown>).id);
  const starter = createDefaultSectionContent(
    pageType === "custom" ? "hero_minimal" : "property_showcase"
  );
  await supabase.from("cms_sections").insert({
    page_id: pageId,
    section_type: pageType === "custom" ? "hero_minimal" : "property_showcase",
    variant: starter.variant,
    sort_order: 0,
    is_visible: true,
    is_deleted_draft: false,
    draft_content: {
      ...starter.content,
      heading: title,
    },
    updated_by: session.userId,
  });

  if (seoTitle || seoDescription) {
    await supabase.from("seo_metadata").upsert(
      {
        entity_type: "cms_page",
        entity_id: pageId,
        locale: "en",
        draft_title: seoTitle || null,
        draft_description: seoDescription || null,
        canonical_path: `/${slug}`,
        status: "draft",
      },
      { onConflict: "entity_type,entity_id,locale" }
    );
  }

  await writeActivityLog({
    actorId: session.userId,
    action: "cms_page_created",
    entityType: "cms_page",
    entityId: pageId,
    propertyId: propertyId ?? null,
    metadata: { slug, pageType },
  });

  revalidatePath("/admin/pages");
  return { ok: true, data: { id: pageId, slug } };
}

export async function saveCmsDraftAction(input: {
  pageId: string;
  title: string;
  expectedDraftVersion: number;
  sections: CmsSectionPayload[];
  seo?: {
    draftTitle?: string;
    draftDescription?: string;
    draftOgTitle?: string;
    draftOgDescription?: string;
    canonicalPath?: string;
    ogMediaId?: string;
    noindex?: boolean;
  };
  seoFr?: {
    draftTitle?: string;
    draftDescription?: string;
    draftOgTitle?: string;
    draftOgDescription?: string;
    canonicalPath?: string;
    ogMediaId?: string;
    noindex?: boolean;
  };
}): Promise<ActionResult<{ draftVersion: number }>> {
  const idCheck = uuidSchema.safeParse(input.pageId);
  if (!idCheck.success) return { ok: false, error: "Invalid page identifier." };

  const scope = await assertPageScope(idCheck.data);
  if (!scope.ok) return scope;

  if (scope.draftVersion !== input.expectedDraftVersion) {
    return {
      ok: false,
      error: `This page was updated elsewhere (expected draft v${input.expectedDraftVersion}, found v${scope.draftVersion}). Reload before saving.`,
    };
  }

  const trimmedTitle = input.title.trim();
  if (trimmedTitle.length < 2 || trimmedTitle.length > 120) {
    return { ok: false, error: "Page title must be between 2 and 120 characters." };
  }

  const validatedSections = [];
  for (const [idx, s] of input.sections.entries()) {
    const parsed = baseSectionSchema.safeParse({
      id: s.id,
      sectionType: s.sectionType,
      variant: s.variant ?? null,
      sortOrder: idx,
      isVisible: Boolean(s.isVisible),
      content: s.content ?? {},
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return {
        ok: false,
        error: `Section ${idx + 1} (${s.sectionType}): ${issue?.message ?? "Invalid section content."}`,
      };
    }
    validatedSections.push({
      id: parsed.data.id,
      page_id: idCheck.data,
      section_type: parsed.data.sectionType,
      variant: parsed.data.variant ?? null,
      sort_order: idx,
      is_visible: parsed.data.isVisible,
      is_deleted_draft: Boolean(s.isDeletedDraft),
      draft_content: parsed.data.content,
      updated_by: scope.userId,
    });
  }

  const supabase = await createSupabaseServerClient();

  const { error: delError } = await supabase
    .from("cms_sections")
    .delete()
    .eq("page_id", idCheck.data);
  if (delError) return { ok: false, error: delError.message };

  if (validatedSections.length > 0) {
    const { error: insError } = await supabase
      .from("cms_sections")
      .insert(validatedSections);
    if (insError) return { ok: false, error: insError.message };
  }

  if (input.seo) {
    const ogId = optionalUuidSchema.safeParse(input.seo.ogMediaId);
    const canonical = input.seo.canonicalPath?.trim();
    if (canonical && !safeHrefSchema.safeParse(canonical).success) {
      return { ok: false, error: "SEO canonical path must be a safe relative path or URL." };
    }
    await supabase.from("seo_metadata").upsert(
      {
        entity_type: "cms_page",
        entity_id: idCheck.data,
        locale: "en",
        draft_title: input.seo.draftTitle?.trim() || null,
        draft_description: input.seo.draftDescription?.trim() || null,
        draft_og_title: input.seo.draftOgTitle?.trim() || null,
        draft_og_description: input.seo.draftOgDescription?.trim() || null,
        canonical_path: canonical || (scope.slug === "home" ? "/" : `/${scope.slug}`),
        og_media_id: ogId.success ? ogId.data ?? null : null,
        noindex: Boolean(input.seo.noindex),
      },
      { onConflict: "entity_type,entity_id,locale" }
    );
  }

  if (input.seoFr) {
    const ogIdFr = optionalUuidSchema.safeParse(input.seoFr.ogMediaId);
    const canonicalFr = input.seoFr.canonicalPath?.trim();
    if (canonicalFr && !safeHrefSchema.safeParse(canonicalFr).success) {
      return {
        ok: false,
        error: "French SEO canonical path must be a safe relative path or URL.",
      };
    }
    await supabase.from("seo_metadata").upsert(
      {
        entity_type: "cms_page",
        entity_id: idCheck.data,
        locale: "fr",
        draft_title: input.seoFr.draftTitle?.trim() || null,
        draft_description: input.seoFr.draftDescription?.trim() || null,
        draft_og_title: input.seoFr.draftOgTitle?.trim() || null,
        draft_og_description: input.seoFr.draftOgDescription?.trim() || null,
        canonical_path:
          canonicalFr || (scope.slug === "home" ? "/fr" : `/fr/${scope.slug}`),
        og_media_id: ogIdFr.success ? ogIdFr.data ?? null : null,
        noindex: Boolean(input.seoFr.noindex),
      },
      { onConflict: "entity_type,entity_id,locale" }
    );
  }

  const nextDraftVersion = scope.draftVersion + 1;
  const { error: updErr } = await supabase
    .from("cms_pages")
    .update({
      title: trimmedTitle,
      has_unpublished_changes: true,
      draft_version: nextDraftVersion,
    })
    .eq("id", idCheck.data);

  if (updErr) return { ok: false, error: updErr.message };

  await writeActivityLog({
    actorId: scope.userId,
    action: "cms_draft_saved",
    entityType: "cms_page",
    entityId: idCheck.data,
    propertyId: scope.propertyId,
    metadata: { slug: scope.slug, sectionCount: validatedSections.length, draftVersion: nextDraftVersion },
  });

  revalidatePath(`/admin/pages/${idCheck.data}`);
  revalidatePath(`/admin/pages/${idCheck.data}/preview`);
  return { ok: true, data: { draftVersion: nextDraftVersion } };
}

export async function publishCmsPageAction(input: {
  pageId: string;
  expectedDraftVersion: number;
  changeSummary?: string;
}): Promise<ActionResult<{ versionNumber: number; draftVersion: number }>> {
  const idCheck = uuidSchema.safeParse(input.pageId);
  if (!idCheck.success) return { ok: false, error: "Invalid page identifier." };

  const scope = await assertPageScope(idCheck.data);
  if (!scope.ok) return scope;
  if (!scope.canPublish) {
    return { ok: false, error: "You do not have publishing permissions." };
  }

  const supabase = await createSupabaseServerClient();
  // Genuinely atomic single-transaction bilingual publish (EN + FR snapshots,
  // independent EN/FR revisions, and EN/FR SEO metadata published together).
  const { data, error } = await supabase.rpc("publish_cms_page_bilingual", {
    p_page_id: idCheck.data,
    p_change_summary: input.changeSummary?.trim() || null,
    p_expected_draft_version: input.expectedDraftVersion,
  });

  if (error) return { ok: false, error: error.message };
  const result = (data ?? {}) as Record<string, unknown>;
  const finalDraftVersion = Number(
    result.draftVersion ?? scope.draftVersion + 1
  );

  const enPath = scope.slug === "home" ? "/" : `/${scope.slug}`;
  const frPath = scope.slug === "home" ? "/fr" : `/fr/${scope.slug}`;

  revalidatePath("/admin/pages");
  revalidatePath(`/admin/pages/${idCheck.data}`);
  revalidatePath(`/admin/pages/${idCheck.data}/revisions`);
  revalidatePath("/");
  revalidatePath("/fr");
  revalidatePath(enPath);
  revalidatePath(frPath);
  invalidatePublishedContent();
  revalidatePath("/sitemap.xml");
  void notifyIndexNowPaths([enPath, frPath], "cms_page_publish");

  return {
    ok: true,
    data: {
      versionNumber: Number(result.versionNumber ?? 1),
      draftVersion: finalDraftVersion,
    },
  };
}

export async function discardCmsDraftAction(pageId: string): Promise<ActionResult<{ draftVersion: number }>> {
  const idCheck = uuidSchema.safeParse(pageId);
  if (!idCheck.success) return { ok: false, error: "Invalid page identifier." };

  const scope = await assertPageScope(idCheck.data);
  if (!scope.ok) return scope;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("discard_cms_draft", {
    p_page_id: idCheck.data,
    p_locale: "en",
  });
  if (error) return { ok: false, error: error.message };

  const result = (data ?? {}) as Record<string, unknown>;
  revalidatePath(`/admin/pages/${idCheck.data}`);
  revalidatePath(`/admin/pages/${idCheck.data}/preview`);
  return { ok: true, data: { draftVersion: Number(result.draftVersion ?? scope.draftVersion + 1) } };
}

export async function setCmsPageStatusAction(
  pageId: string,
  targetStatus: "draft" | "archived"
): Promise<ActionResult<{ status: string }>> {
  const idCheck = uuidSchema.safeParse(pageId);
  if (!idCheck.success) return { ok: false, error: "Invalid page identifier." };

  const scope = await assertPageScope(idCheck.data);
  if (!scope.ok) return scope;
  if (!scope.canPublish) {
    return { ok: false, error: "Insufficient permissions to unpublish or archive pages." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("set_cms_page_status", {
    p_page_id: idCheck.data,
    p_status: targetStatus,
  });
  if (error) return { ok: false, error: error.message };

  const result = (data ?? {}) as Record<string, unknown>;
  revalidatePath("/admin/pages");
  revalidatePath(`/admin/pages/${idCheck.data}`);
  revalidatePath(`/${scope.slug}`);
  invalidatePublishedContent();
  revalidatePath("/sitemap.xml");
  void notifyIndexNowPaths(
    [scope.slug === "home" ? "/" : `/${scope.slug}`],
    `cms_page_status_${targetStatus}`
  );
  return { ok: true, data: { status: String(result.status ?? targetStatus) } };
}

export async function restoreCmsRevisionAction(
  pageId: string,
  revisionId: string
): Promise<ActionResult<{ restoredVersionNumber: number; draftVersion: number }>> {
  const pCheck = uuidSchema.safeParse(pageId);
  const rCheck = uuidSchema.safeParse(revisionId);
  if (!pCheck.success || !rCheck.success) {
    return { ok: false, error: "Invalid identifier." };
  }

  const scope = await assertPageScope(pCheck.data);
  if (!scope.ok) return scope;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("restore_cms_revision_to_draft", {
    p_page_id: pCheck.data,
    p_revision_id: rCheck.data,
  });
  if (error) return { ok: false, error: error.message };

  const result = (data ?? {}) as Record<string, unknown>;
  revalidatePath(`/admin/pages/${pCheck.data}`);
  revalidatePath(`/admin/pages/${pCheck.data}/revisions`);
  revalidatePath(`/admin/pages/${pCheck.data}/preview`);
  return {
    ok: true,
    data: {
      restoredVersionNumber: Number(result.restoredVersionNumber ?? 1),
      draftVersion: Number(result.draftVersion ?? scope.draftVersion + 1),
    },
  };
}

export async function deleteCmsPageAction(pageId: string): Promise<ActionResult<{ deleted: true }>> {
  const idCheck = uuidSchema.safeParse(pageId);
  if (!idCheck.success) return { ok: false, error: "Invalid page identifier." };

  const scope = await assertPageScope(idCheck.data);
  if (!scope.ok) return scope;
  if (scope.isSystemPage) {
    return { ok: false, error: "Built-in system pages cannot be deleted." };
  }
  if (!scope.canPublish) {
    return { ok: false, error: "Insufficient permissions to delete pages." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("cms_pages").delete().eq("id", idCheck.data);
  if (error) return { ok: false, error: error.message };

  await writeActivityLog({
    actorId: scope.userId,
    action: "cms_page_deleted",
    entityType: "cms_page",
    entityId: idCheck.data,
    propertyId: scope.propertyId,
    metadata: { slug: scope.slug },
  });

  revalidatePath("/admin/pages");
  revalidatePath(`/${scope.slug}`);
  invalidatePublishedContent();
  revalidatePath("/sitemap.xml");
  void notifyIndexNowPaths(
    [scope.slug === "home" ? "/" : `/${scope.slug}`],
    "cms_page_delete"
  );
  return { ok: true, data: { deleted: true } };
}

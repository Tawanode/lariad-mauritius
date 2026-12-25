import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolvePublicMediaUrl } from "@/lib/media/resolve";
import { normalizeSnapshotSections } from "@/lib/cms/render-types";
import type { CmsPageType, CmsSectionPayload, CmsSectionType } from "@/types/cms";
import type {
  AdminCmsMediaOption,
  AdminCmsPageDetail,
  AdminCmsPageSummary,
  AdminCmsRevisionItem,
} from "./cms-types";

type AnyRow = Record<string, unknown>;

export async function listAdminCmsPages(): Promise<AdminCmsPageSummary[]> {
  const supabase = await createSupabaseServerClient();

  const [pagesRes, sectionsRes, pubsRes, seoRes, propsRes] = await Promise.all([
    supabase
      .from("cms_pages")
      .select(
        "id,slug,page_type,title,status,property_id,room_category_id,is_system_page,draft_version,has_unpublished_changes,published_at,updated_at"
      )
      .order("is_system_page", { ascending: false })
      .order("slug", { ascending: true }),
    supabase
      .from("cms_sections")
      .select("page_id,is_deleted_draft")
      .eq("is_deleted_draft", false),
    supabase
      .from("cms_publications")
      .select("page_id,version_number")
      .eq("locale", "en"),
    supabase
      .from("seo_metadata")
      .select("entity_id,published_title,draft_title")
      .eq("entity_type", "cms_page")
      .eq("locale", "en"),
    supabase.from("properties").select("id,name"),
  ]);

  if (pagesRes.error) return [];

  const sectionCounts = new Map<string, number>();
  for (const s of (sectionsRes.data ?? []) as unknown as AnyRow[]) {
    const pid = String(s.page_id);
    sectionCounts.set(pid, (sectionCounts.get(pid) ?? 0) + 1);
  }

  const pubVersions = new Map<string, number>();
  for (const p of (pubsRes.data ?? []) as unknown as AnyRow[]) {
    pubVersions.set(String(p.page_id), Number(p.version_number ?? 1));
  }

  const seoSet = new Set<string>();
  for (const s of (seoRes.data ?? []) as unknown as AnyRow[]) {
    if (s.published_title || s.draft_title) seoSet.add(String(s.entity_id));
  }

  const propMap = new Map<string, string>();
  for (const p of (propsRes.data ?? []) as unknown as AnyRow[]) {
    propMap.set(String(p.id), String(p.name));
  }

  return ((pagesRes.data ?? []) as unknown as AnyRow[]).map((row) => {
    const id = String(row.id);
    const propertyId = (row.property_id as string | null) ?? null;
    return {
      id,
      slug: String(row.slug),
      pageType: String(row.page_type) as CmsPageType,
      title: String(row.title),
      status: String(row.status) as "draft" | "published" | "archived",
      propertyId,
      propertyName: propertyId ? propMap.get(propertyId) ?? null : null,
      roomCategoryId: (row.room_category_id as string | null) ?? null,
      isSystemPage: Boolean(row.is_system_page),
      draftVersion: Number(row.draft_version ?? 1),
      hasUnpublishedChanges: Boolean(row.has_unpublished_changes),
      publishedVersion: pubVersions.get(id) ?? null,
      sectionCount: sectionCounts.get(id) ?? 0,
      seoConfigured: seoSet.has(id),
      publishedAt: (row.published_at as string | null) ?? null,
      updatedAt: String(row.updated_at),
    };
  });
}

export async function getAdminCmsPageDetail(pageId: string): Promise<AdminCmsPageDetail | null> {
  const supabase = await createSupabaseServerClient();

  const [pageRes, sectionsRes, pubRes, seoRes, seoFrRes] = await Promise.all([
    supabase
      .from("cms_pages")
      .select(
        "id,slug,page_type,title,status,property_id,room_category_id,is_system_page,draft_version,has_unpublished_changes,published_at,updated_at"
      )
      .eq("id", pageId)
      .maybeSingle(),
    supabase
      .from("cms_sections")
      .select("id,section_type,variant,sort_order,is_visible,is_deleted_draft,draft_content")
      .eq("page_id", pageId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("cms_publications")
      .select("version_number,snapshot")
      .eq("page_id", pageId)
      .eq("locale", "en")
      .maybeSingle(),
    supabase
      .from("seo_metadata")
      .select(
        "draft_title,draft_description,draft_og_title,draft_og_description,canonical_path,og_media_id,noindex,status"
      )
      .eq("entity_type", "cms_page")
      .eq("entity_id", pageId)
      .eq("locale", "en")
      .maybeSingle(),
    supabase
      .from("seo_metadata")
      .select(
        "draft_title,draft_description,draft_og_title,draft_og_description,published_title,published_description,published_og_title,published_og_description,canonical_path,og_media_id,noindex,status"
      )
      .eq("entity_type", "cms_page")
      .eq("entity_id", pageId)
      .eq("locale", "fr")
      .maybeSingle(),
  ]);

  if (pageRes.error || !pageRes.data) return null;
  const page = pageRes.data as unknown as AnyRow;
  const sections: CmsSectionPayload[] = ((sectionsRes.data ?? []) as unknown as AnyRow[]).map(
    (s, idx) => ({
      id: String(s.id),
      sectionType: String(s.section_type) as CmsSectionType,
      variant: (s.variant as string | null) ?? null,
      sortOrder: typeof s.sort_order === "number" ? s.sort_order : idx,
      isVisible: Boolean(s.is_visible),
      isDeletedDraft: Boolean(s.is_deleted_draft),
      content:
        s.draft_content && typeof s.draft_content === "object"
          ? (s.draft_content as Record<string, unknown>)
          : {},
    })
  );

  const pub = pubRes.data as unknown as AnyRow | null;
  const seo = seoRes.data as unknown as AnyRow | null;
  const seoFr = seoFrRes.data as unknown as AnyRow | null;

  return {
    id: String(page.id),
    slug: String(page.slug),
    pageType: String(page.page_type) as CmsPageType,
    title: String(page.title),
    status: String(page.status) as "draft" | "published" | "archived",
    propertyId: (page.property_id as string | null) ?? null,
    roomCategoryId: (page.room_category_id as string | null) ?? null,
    isSystemPage: Boolean(page.is_system_page),
    draftVersion: Number(page.draft_version ?? 1),
    hasUnpublishedChanges: Boolean(page.has_unpublished_changes),
    publishedVersion: pub ? Number(pub.version_number ?? 1) : null,
    publishedAt: (page.published_at as string | null) ?? null,
    updatedAt: String(page.updated_at),
    sections,
    publishedSnapshot: pub ? normalizeSnapshotSections(pub.snapshot) : [],
    seo: {
      draftTitle: String(seo?.draft_title ?? ""),
      draftDescription: String(seo?.draft_description ?? ""),
      draftOgTitle: String(seo?.draft_og_title ?? ""),
      draftOgDescription: String(seo?.draft_og_description ?? ""),
      canonicalPath: String(
        seo?.canonical_path ?? (page.slug === "home" ? "/" : `/${String(page.slug)}`)
      ),
      ogMediaId: String(seo?.og_media_id ?? ""),
      noindex: Boolean(seo?.noindex ?? false),
      status: String(seo?.status ?? "draft"),
    },
    seoFr: {
      draftTitle: String(seoFr?.draft_title ?? seoFr?.published_title ?? ""),
      draftDescription: String(
        seoFr?.draft_description ?? seoFr?.published_description ?? ""
      ),
      draftOgTitle: String(
        seoFr?.draft_og_title ?? seoFr?.published_og_title ?? ""
      ),
      draftOgDescription: String(
        seoFr?.draft_og_description ?? seoFr?.published_og_description ?? ""
      ),
      canonicalPath: String(
        seoFr?.canonical_path ??
          (page.slug === "home" ? "/fr" : `/fr/${String(page.slug)}`)
      ),
      ogMediaId: String(seoFr?.og_media_id ?? ""),
      noindex: Boolean(seoFr?.noindex ?? seo?.noindex ?? false),
      status: String(seoFr?.status ?? "draft"),
    },
  };
}

export async function listAdminCmsRevisions(pageId: string): Promise<AdminCmsRevisionItem[]> {
  const supabase = await createSupabaseServerClient();

  const [revRes, usersRes] = await Promise.all([
    supabase
      .from("cms_revisions")
      .select("id,page_id,locale,version_number,snapshot,change_summary,status,published_by,created_at")
      .eq("page_id", pageId)
      .order("version_number", { ascending: false }),
    supabase.from("admin_users").select("id,email"),
  ]);

  if (revRes.error) return [];
  const emailById = new Map<string, string>();
  for (const u of (usersRes.data ?? []) as unknown as AnyRow[]) {
    emailById.set(String(u.id), String(u.email));
  }

  return ((revRes.data ?? []) as unknown as AnyRow[]).map((row) => {
    const actorId = (row.published_by as string | null) ?? null;
    return {
      id: String(row.id),
      pageId: String(row.page_id),
      locale: String(row.locale ?? "en"),
      versionNumber: Number(row.version_number ?? 1),
      snapshot: normalizeSnapshotSections(row.snapshot),
      changeSummary: (row.change_summary as string | null) ?? null,
      status: String(row.status ?? "published"),
      publishedBy: actorId,
      publishedByEmail: actorId ? emailById.get(actorId) ?? null : null,
      createdAt: String(row.created_at),
    };
  });
}

export async function listAdminCmsMediaOptions(): Promise<AdminCmsMediaOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("media_assets")
    .select("id,source_type,visibility,storage_bucket,storage_path,public_url,alt_text,caption,property_id")
    .order("created_at", { ascending: false })
    .limit(120);

  if (error || !data) return [];
  const out: AdminCmsMediaOption[] = [];
  for (const row of data as unknown as AnyRow[]) {
    const url =
      resolvePublicMediaUrl(
        {
          source_type: row.source_type as string | null,
          visibility: row.visibility as string | null,
          storage_bucket: row.storage_bucket as string | null,
          storage_path: row.storage_path as string | null,
          public_url: row.public_url as string | null,
        },
        process.env.NEXT_PUBLIC_SUPABASE_URL
      ) ?? "";
    if (!url) continue;
    out.push({
      id: String(row.id),
      url,
      alt: String(row.alt_text ?? ""),
      caption: (row.caption as string | null) ?? null,
      visibility: String(row.visibility ?? "private_draft"),
      propertyId: (row.property_id as string | null) ?? null,
    });
  }
  return out;
}

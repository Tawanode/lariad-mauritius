import type { CmsPageType, CmsSectionPayload } from "@/types/cms";

export interface AdminCmsPageSummary {
  id: string;
  slug: string;
  pageType: CmsPageType;
  title: string;
  status: "draft" | "published" | "archived";
  propertyId: string | null;
  propertyName: string | null;
  roomCategoryId: string | null;
  isSystemPage: boolean;
  draftVersion: number;
  hasUnpublishedChanges: boolean;
  publishedVersion: number | null;
  sectionCount: number;
  seoConfigured: boolean;
  publishedAt: string | null;
  updatedAt: string;
}

export interface AdminCmsPageSeoDraft {
  draftTitle: string;
  draftDescription: string;
  draftOgTitle: string;
  draftOgDescription: string;
  canonicalPath: string;
  ogMediaId: string;
  noindex: boolean;
  status: string;
}

export interface AdminCmsRevisionItem {
  id: string;
  pageId: string;
  locale: string;
  versionNumber: number;
  snapshot: CmsSectionPayload[];
  changeSummary: string | null;
  status: string;
  publishedBy: string | null;
  publishedByEmail: string | null;
  createdAt: string;
}

export interface AdminCmsPageDetail {
  id: string;
  slug: string;
  pageType: CmsPageType;
  title: string;
  status: "draft" | "published" | "archived";
  propertyId: string | null;
  roomCategoryId: string | null;
  isSystemPage: boolean;
  draftVersion: number;
  hasUnpublishedChanges: boolean;
  publishedVersion: number | null;
  publishedAt: string | null;
  updatedAt: string;
  sections: CmsSectionPayload[];
  publishedSnapshot: CmsSectionPayload[];
  seo: AdminCmsPageSeoDraft;
  seoFr: AdminCmsPageSeoDraft;
}

export interface AdminCmsMediaOption {
  id: string;
  url: string;
  alt: string;
  caption: string | null;
  visibility: string;
  propertyId: string | null;
}

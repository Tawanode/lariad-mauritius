"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Archive,
  ExternalLink,
  Eye,
  FilePlus2,
  History,
  Lock,
  Pencil,
  Search,
  Trash2,
} from "lucide-react";
import type { AdminCmsPageSummary } from "@/lib/admin/cms-types";
import {
  deleteCmsPageAction,
  setCmsPageStatusAction,
} from "@/app/(admin)/admin/pages/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  adminInputClass,
  adminPrimaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

const PAGE_TYPE_LABELS: Record<string, string> = {
  home: "Homepage",
  properties_index: "Properties Index",
  rooms: "Rooms Page",
  experiences: "Experiences",
  gallery: "Gallery",
  about: "About Us",
  contact: "Contact",
  custom: "Custom Page",
  property_detail_template: "Property Detail Template",
  property_rooms_template: "Property Rooms Template",
  room_detail_template: "Room Detail Template",
  property_detail: "Property Detail",
};

function publicPathForPage(page: AdminCmsPageSummary): string | null {
  if (
    page.pageType === "property_detail_template" ||
    page.pageType === "property_rooms_template" ||
    page.pageType === "room_detail_template"
  ) {
    return null;
  }
  if (page.slug === "home") return "/";
  return `/${page.slug}`;
}

export function PagesListClient({
  initialPages,
  properties,
  canPublish,
}: {
  initialPages: AdminCmsPageSummary[];
  properties: Array<{ id: string; name: string }>;
  canPublish: boolean;
}) {
  const router = useRouter();
  const { pushToast } = useToast();
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialPages.filter((p) => {
      if (typeFilter !== "all" && p.pageType !== typeFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (propertyFilter === "global" && p.propertyId !== null) return false;
      if (
        propertyFilter !== "all" &&
        propertyFilter !== "global" &&
        p.propertyId !== propertyFilter
      ) {
        return false;
      }
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.slug.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [initialPages, query, typeFilter, statusFilter, propertyFilter]);

  const handleArchive = async (page: AdminCmsPageSummary) => {
    if (!window.confirm(`Archive "${page.title}"? It will be removed from public access.`)) return;
    setBusyId(page.id);
    const res = await setCmsPageStatusAction(page.id, "archived");
    setBusyId(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not archive page", description: res.error });
    } else {
      pushToast({ tone: "success", title: "Page archived" });
      router.refresh();
    }
  };

  const handleDelete = async (page: AdminCmsPageSummary) => {
    if (!window.confirm(`Permanently delete "${page.title}"? This cannot be undone.`)) return;
    setBusyId(page.id);
    const res = await deleteCmsPageAction(page.id);
    setBusyId(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Could not delete page", description: res.error });
    } else {
      pushToast({ tone: "success", title: "Page deleted" });
      router.refresh();
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Website Pages" }]}
        title="Website Pages"
        subtitle="Manage built-in pages, dynamic property and room templates, and custom public pages using typed CMS sections."
        actions={
          <Link href="/admin/pages/new" className={adminPrimaryBtnClass}>
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>New Page or Template</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-[6px] border border-[#E6D4B7] bg-white p-4">
        <div className="relative">
          <Search className="h-3.5 w-3.5 text-[#62685F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search pages"
            placeholder="Search title or slug…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={`${adminInputClass} pl-8`}
          />
        </div>
        <select
          aria-label="Filter by page type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className={adminSelectClass}
        >
          <option value="all">All Page Types</option>
          {Object.entries(PAGE_TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by property scope"
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className={adminSelectClass}
        >
          <option value="all">All Scopes</option>
          <option value="global">Global / Website-Wide</option>
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={adminSelectClass}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
              <th className="px-4 py-3">Page</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Scope</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-center">Sections</th>
              <th className="px-4 py-3">SEO</th>
              <th className="px-4 py-3">Updated</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F8F5EE]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-[#62685F]">
                  No pages match the selected filters.
                </td>
              </tr>
            ) : (
              filtered.map((page) => {
                const publicPath = publicPathForPage(page);
                return (
                  <tr key={page.id} className="hover:bg-[#F8F5EE]/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/admin/pages/${page.id}`}
                          className="font-semibold text-[#232923] hover:text-[#263E32] hover:underline"
                        >
                          {page.title}
                        </Link>
                        {page.isSystemPage && (
                          <span title="Protected built-in route">
                            <Lock className="h-3 w-3 text-[#62685F]" aria-hidden="true" />
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#62685F]">
                        {publicPath ?? `template:${page.slug}`}
                        {page.hasUnpublishedChanges && (
                          <span className="ml-2 inline-block rounded bg-[#B87D3B]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#6B4214]">
                            Unpublished changes
                          </span>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#232923]">
                      {PAGE_TYPE_LABELS[page.pageType] ?? page.pageType}
                    </td>
                    <td className="px-4 py-3 text-[#62685F]">
                      {page.propertyName ?? "Global"}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={page.status} />
                      {page.publishedVersion ? (
                        <span className="ml-1.5 text-[10px] text-[#62685F]">
                          v{page.publishedVersion}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-[#232923]">
                      {page.sectionCount}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-[4px] px-2 py-0.5 text-[10px] font-semibold ${
                          page.seoConfigured
                            ? "bg-[#263E32]/10 text-[#263E32]"
                            : "bg-[#F8F5EE] text-[#62685F]"
                        }`}
                      >
                        {page.seoConfigured ? "Custom" : "Default"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#62685F] whitespace-nowrap">
                      {new Date(page.updatedAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/pages/${page.id}`}
                          aria-label={`Edit ${page.title}`}
                          title="Edit page"
                          className="rounded border border-[#D8CBB3] p-1.5 text-[#232923] hover:bg-[#F8F5EE]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/admin/pages/${page.id}/preview`}
                          aria-label={`Preview ${page.title}`}
                          title="Preview draft"
                          className="rounded border border-[#D8CBB3] p-1.5 text-[#232923] hover:bg-[#F8F5EE]"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/admin/pages/${page.id}/revisions`}
                          aria-label={`Revisions for ${page.title}`}
                          title="Revision history"
                          className="rounded border border-[#D8CBB3] p-1.5 text-[#232923] hover:bg-[#F8F5EE]"
                        >
                          <History className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        {publicPath && page.status === "published" && (
                          <Link
                            href={publicPath}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View live ${page.title}`}
                            title="View live page"
                            className="rounded border border-[#D8CBB3] p-1.5 text-[#263E32] hover:bg-[#F8F5EE]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        )}
                        {!page.isSystemPage && canPublish && page.status !== "archived" && (
                          <button
                            type="button"
                            disabled={busyId === page.id}
                            onClick={() => handleArchive(page)}
                            aria-label={`Archive ${page.title}`}
                            title="Archive page"
                            className="rounded border border-[#D8CBB3] p-1.5 text-[#6B4214] hover:bg-[#B87D3B]/10 cursor-pointer"
                          >
                            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                        {!page.isSystemPage && canPublish && (
                          <button
                            type="button"
                            disabled={busyId === page.id}
                            onClick={() => handleDelete(page)}
                            aria-label={`Delete ${page.title}`}
                            title="Delete custom page"
                            className="rounded border border-[#9E3A2A]/35 p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

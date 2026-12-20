"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Archive,
  RotateCcw,
  Trash2,
  Send,
  EyeOff,
} from "lucide-react";
import type { AdminPropertyListItem } from "@/lib/admin/types";
import {
  setPropertyLifecycleAction,
  publishPropertyAction,
  deletePropertyAction,
} from "@/app/(admin)/admin/properties/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";
import {
  Pagination,
  SearchInput,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

interface PropertiesListClientProps {
  initialProperties: AdminPropertyListItem[];
  canCreate: boolean;
  canPublish: boolean;
  canDelete: boolean;
  initialStatusFilter?: string;
}

const PAGE_SIZE = 10;

export function PropertiesListClient({
  initialProperties,
  canCreate,
  canPublish,
  canDelete,
  initialStatusFilter = "all",
}: PropertiesListClientProps) {
  const { pushToast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);
  const [sortBy, setSortBy] = useState<"updated" | "name" | "rooms">("updated");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: "publish" | "unpublish" | "archive" | "restore" | "delete";
    property: AdminPropertyListItem;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialProperties
      .filter((p) => {
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.city ?? "").toLowerCase().includes(q) ||
          (p.island ?? "").toLowerCase().includes(q) ||
          (p.region ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "rooms") return b.roomCount - a.roomCount;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [initialProperties, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const runConfirmed = async () => {
    if (!confirmState) return;
    const { action, property } = confirmState;
    setBusyId(property.id);

    let result;
    if (action === "publish") {
      result = await publishPropertyAction(property.id);
    } else if (action === "archive") {
      result = await setPropertyLifecycleAction(property.id, "archived");
    } else if (action === "unpublish" || action === "restore") {
      result = await setPropertyLifecycleAction(property.id, "draft");
    } else {
      result = await deletePropertyAction(property.id);
    }

    setBusyId(null);
    setConfirmState(null);

    if (!result.ok) {
      pushToast({
        tone: "error",
        title: "Action failed",
        description: result.error,
      });
      return;
    }

    pushToast({
      tone: "success",
      title:
        action === "publish"
          ? "Property published"
          : action === "archive"
            ? "Property archived"
            : action === "restore"
              ? "Property restored to draft"
              : action === "unpublish"
                ? "Property unpublished"
                : "Property deleted",
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Properties" }]}
        title="Properties"
        subtitle="Manage properties, drafts, publication status, and public visibility."
        actions={
          canCreate ? (
            <Link href="/admin/properties/new" className={adminPrimaryBtnClass}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Property</span>
            </Link>
          ) : undefined
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search by name, city, or island…"
          ariaLabel="Search properties"
        />
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className={`${adminSelectClass} sm:w-44`}
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          aria-label="Sort properties"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as "updated" | "name" | "rooms")}
          className={`${adminSelectClass} sm:w-44`}
        >
          <option value="updated">Recently updated</option>
          <option value="name">Name (A–Z)</option>
          <option value="rooms">Most accommodations</option>
        </select>
      </div>

      {paged.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No properties match your filter"
          description="Try clearing your search or status filter, or create a new property to expand your portfolio."
          action={
            canCreate ? (
              <Link href="/admin/properties/new" className={adminPrimaryBtnClass}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Property</span>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Rooms / Units</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE] text-sm">
                {paged.map((prop) => {
                  const loc = [prop.city, prop.island || prop.region]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr key={prop.id} className="hover:bg-[#F8F5EE]/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-11 w-16 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                            {prop.coverUrl ? (
                              <img
                                src={prop.coverUrl}
                                alt={prop.coverAlt}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Link
                                href={`/admin/properties/${prop.id}`}
                                className="font-semibold text-[#232923] hover:text-[#263E32] truncate"
                              >
                                {prop.name}
                              </Link>
                              {prop.isPrimary && <StatusBadge status="primary" />}
                            </div>
                            <p className="text-[11px] text-[#62685F] truncate">
                              /properties/{prop.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#62685F]">
                        {loc || "—"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#232923] tabular-nums">
                        {prop.roomCount} {prop.roomCount === 1 ? "room" : "rooms"} &middot;{" "}
                        {prop.unitCount} {prop.unitCount === 1 ? "unit" : "units"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={prop.status} />
                          {prop.hasUnpublishedChanges && prop.status === "published" && (
                            <StatusBadge status="unpublished_changes" label="Draft Pending" />
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge
                          status="enquiry_only"
                          label={
                            prop.bookingMode === "enquiry_only"
                              ? "Enquiry Only"
                              : prop.bookingMode
                          }
                        />
                      </td>
                      <td className="px-4 py-3 text-xs text-[#62685F] whitespace-nowrap">
                        {new Date(prop.updatedAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            href={`/admin/properties/${prop.id}`}
                            title="Edit property"
                            className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          <Link
                            href={`/admin/properties/${prop.id}/preview`}
                            title="Preview draft"
                            className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#232923]"
                          >
                            <Eye className="h-4 w-4" aria-hidden="true" />
                          </Link>
                          {prop.status === "published" && (
                            <a
                              href={buildPublicSiteUrl(`/properties/${prop.slug}`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open public page"
                              className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#263E32]"
                            >
                              <ExternalLink className="h-4 w-4" aria-hidden="true" />
                            </a>
                          )}
                          {canPublish && prop.status !== "published" && prop.status !== "archived" && (
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => setConfirmState({ action: "publish", property: prop })}
                              title="Publish property"
                              className="rounded p-1.5 text-[#263E32] hover:bg-[#263E32]/10 cursor-pointer"
                            >
                              <Send className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          {canPublish && prop.status === "published" && (
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => setConfirmState({ action: "unpublish", property: prop })}
                              title="Unpublish property"
                              className="rounded p-1.5 text-[#7A4B16] hover:bg-[#E6D4B7]/40 cursor-pointer"
                            >
                              <EyeOff className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          {canPublish && prop.status !== "archived" && !prop.isPrimary && (
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => setConfirmState({ action: "archive", property: prop })}
                              title="Archive property"
                              className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#9E3A2A] cursor-pointer"
                            >
                              <Archive className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          {canPublish && prop.status === "archived" && (
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => setConfirmState({ action: "restore", property: prop })}
                              title="Restore to draft"
                              className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE] cursor-pointer"
                            >
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                          {canDelete && prop.status !== "published" && !prop.isPrimary && (
                            <button
                              type="button"
                              disabled={busyId === prop.id}
                              onClick={() => setConfirmState({ action: "delete", property: prop })}
                              title="Delete permanently"
                              className="rounded p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Layout */}
          <div className="md:hidden space-y-3">
            {paged.map((prop) => (
              <div
                key={prop.id}
                className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="h-14 w-20 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                    {prop.coverUrl ? (
                      <img
                        src={prop.coverUrl}
                        alt={prop.coverAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link
                      href={`/admin/properties/${prop.id}`}
                      className="block font-semibold text-sm text-[#232923] truncate"
                    >
                      {prop.name}
                    </Link>
                    <p className="text-xs text-[#62685F] truncate">
                      {[prop.city, prop.island].filter(Boolean).join(", ") || prop.slug}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge status={prop.status} />
                      {prop.isPrimary && <StatusBadge status="primary" />}
                      {prop.hasUnpublishedChanges && prop.status === "published" && (
                        <StatusBadge status="unpublished_changes" label="Draft Pending" />
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#F8F5EE]">
                  <Link href={`/admin/properties/${prop.id}`} className={adminPrimaryBtnClass}>
                    Edit
                  </Link>
                  <Link
                    href={`/admin/properties/${prop.id}/preview`}
                    className={adminSecondaryBtnClass}
                  >
                    Preview
                  </Link>
                  {prop.status === "published" && (
                    <a
                      href={buildPublicSiteUrl(`/properties/${prop.slug}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={adminSecondaryBtnClass}
                    >
                      Public Page
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.action === "publish"
            ? `Publish "${confirmState.property.name}"?`
            : confirmState?.action === "archive"
              ? `Archive "${confirmState.property.name}"?`
              : confirmState?.action === "restore"
                ? `Restore "${confirmState.property.name}"?`
                : confirmState?.action === "unpublish"
                  ? `Unpublish "${confirmState.property.name}"?`
                  : `Permanently delete "${confirmState?.property.name}"?`
        }
        description={
          confirmState?.action === "publish"
            ? "Any unpublished draft changes and draft images referenced by this property will become visible on the public website."
            : confirmState?.action === "archive"
              ? "The property will be removed from public routes and the sitemap, while remaining accessible in internal history."
              : confirmState?.action === "unpublish"
                ? "The property will return to draft status and be hidden from the public website."
                : confirmState?.action === "restore"
                  ? "The property will return to draft status so you can review and publish it again."
                  : "This permanently removes the property record. Properties with rooms, units, or reservations cannot be deleted."
        }
        tone={confirmState?.action === "delete" || confirmState?.action === "archive" ? "danger" : "default"}
        confirmLabel={
          confirmState?.action === "publish"
            ? "Publish"
            : confirmState?.action === "archive"
              ? "Archive"
              : confirmState?.action === "restore"
                ? "Restore"
                : confirmState?.action === "unpublish"
                  ? "Unpublish"
                  : "Delete Permanently"
        }
        busy={Boolean(busyId)}
        onConfirm={() => void runConfirmed()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  Plus,
  Pencil,
  Eye,
  ExternalLink,
  Archive,
  RotateCcw,
  Send,
} from "lucide-react";
import type { AdminPropertyListItem, AdminRoomListItem } from "@/lib/admin/types";
import {
  publishRoomAction,
  setRoomLifecycleAction,
} from "@/app/(admin)/admin/rooms/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";
import {
  SearchInput,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

interface RoomsListClientProps {
  initialRooms: AdminRoomListItem[];
  properties: AdminPropertyListItem[];
  canCreate: boolean;
  canPublish: boolean;
}

export function RoomsListClient({
  initialRooms,
  properties,
  canCreate,
  canPublish,
}: RoomsListClientProps) {
  const { pushToast } = useToast();

  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"order" | "name" | "guests" | "updated">("order");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    action: "publish" | "archive" | "restore";
    room: AdminRoomListItem;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialRooms
      .filter((r) => {
        if (propertyFilter !== "all" && r.propertyId !== propertyFilter) return false;
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (!q) return true;
        return (
          r.name.toLowerCase().includes(q) ||
          r.slug.toLowerCase().includes(q) ||
          r.propertyName.toLowerCase().includes(q) ||
          (r.bedConfiguration ?? "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === "name") return a.name.localeCompare(b.name);
        if (sortBy === "guests") return b.maxGuests - a.maxGuests;
        if (sortBy === "updated") return b.updatedAt.localeCompare(a.updatedAt);
        return a.sortOrder - b.sortOrder;
      });
  }, [initialRooms, search, propertyFilter, statusFilter, sortBy]);

  const runConfirmed = async () => {
    if (!confirmState) return;
    const { action, room } = confirmState;
    setBusyId(room.id);

    const res =
      action === "publish"
        ? await publishRoomAction(room.id)
        : await setRoomLifecycleAction(
            room.id,
            action === "archive" ? "archived" : "draft"
          );

    setBusyId(null);
    setConfirmState(null);

    if (!res.ok) {
      pushToast({ tone: "error", title: "Action failed", description: res.error });
      return;
    }

    pushToast({
      tone: "success",
      title:
        action === "publish"
          ? "Accommodation published"
          : action === "archive"
            ? "Accommodation archived"
            : "Accommodation restored",
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Accommodation" }]}
        title="Accommodation Categories"
        subtitle="Public room and apartment categories grouped by property. Physical bookable units are managed separately."
        actions={
          canCreate ? (
            <Link href="/admin/rooms/new" className={adminPrimaryBtnClass}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Accommodation</span>
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search accommodations…"
          ariaLabel="Search accommodations"
        />
        <select
          aria-label="Filter by property"
          value={propertyFilter}
          onChange={(e) => setPropertyFilter(e.target.value)}
          className={`${adminSelectClass} sm:w-52`}
        >
          <option value="all">All properties</option>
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
          className={`${adminSelectClass} sm:w-40`}
        >
          <option value="all">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
        <select
          aria-label="Sort accommodations"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "order" | "name" | "guests" | "updated")
          }
          className={`${adminSelectClass} sm:w-44`}
        >
          <option value="order">Display order</option>
          <option value="updated">Recently updated</option>
          <option value="name">Name (A–Z)</option>
          <option value="guests">Max guests</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No accommodations found"
          description="Create an accommodation category or adjust your active filters."
          action={
            canCreate ? (
              <Link href="/admin/rooms/new" className={adminPrimaryBtnClass}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Accommodation</span>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
                  <th className="px-4 py-3">Accommodation</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Capacity</th>
                  <th className="px-4 py-3">Units</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE] text-sm">
                {filtered.map((room) => (
                  <tr key={room.id} className="hover:bg-[#F8F5EE]/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-11 w-16 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                          {room.coverUrl ? (
                            <img
                              src={room.coverUrl}
                              alt={room.coverAlt}
                              loading="lazy"
                              decoding="async"
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/rooms/${room.id}`}
                            className="font-semibold text-[#232923] hover:text-[#263E32] truncate block"
                          >
                            {room.name}
                          </Link>
                          <p className="text-[11px] text-[#62685F] truncate">
                            {room.bedConfiguration || room.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#62685F]">
                      {room.propertyName}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#232923]">
                      Max {room.maxGuests}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#232923] tabular-nums">
                      {room.unitCount}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <StatusBadge status={room.status} />
                        {room.hasUnpublishedChanges && room.status === "published" && (
                          <StatusBadge status="unpublished_changes" label="Draft Pending" />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#62685F] whitespace-nowrap">
                      {new Date(room.updatedAt).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/admin/rooms/${room.id}`}
                          title="Edit accommodation"
                          className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE]"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <Link
                          href={`/admin/rooms/${room.id}/preview`}
                          title="Preview draft"
                          className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE]"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        {room.status === "published" && room.propertySlug && (
                          <a
                            href={buildPublicSiteUrl(
                              `/properties/${room.propertySlug}/rooms/${room.slug}`
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="View public room page"
                            className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#263E32]"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        {canPublish && room.status === "draft" && (
                          <button
                            type="button"
                            disabled={busyId === room.id}
                            onClick={() => setConfirmState({ action: "publish", room })}
                            title="Publish"
                            className="rounded p-1.5 text-[#263E32] hover:bg-[#263E32]/10 cursor-pointer"
                          >
                            <Send className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {canPublish && room.status !== "archived" && (
                          <button
                            type="button"
                            disabled={busyId === room.id}
                            onClick={() => setConfirmState({ action: "archive", room })}
                            title="Archive"
                            className="rounded p-1.5 text-[#62685F] hover:text-[#9E3A2A] cursor-pointer"
                          >
                            <Archive className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                        {canPublish && room.status === "archived" && (
                          <button
                            type="button"
                            disabled={busyId === room.id}
                            onClick={() => setConfirmState({ action: "restore", room })}
                            title="Restore"
                            className="rounded p-1.5 text-[#263E32] hover:bg-[#F8F5EE] cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-3">
            {filtered.map((room) => (
              <div
                key={room.id}
                className="rounded-[6px] border border-[#E6D4B7] bg-white p-4 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <div className="h-14 w-20 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                    {room.coverUrl ? (
                      <img
                        src={room.coverUrl}
                        alt={room.coverAlt}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold text-sm text-[#232923] truncate">
                      {room.name}
                    </p>
                    <p className="text-xs text-[#62685F] truncate">
                      {room.propertyName} · Max {room.maxGuests} · {room.unitCount} units
                    </p>
                    <StatusBadge status={room.status} />
                  </div>
                </div>
                <div className="flex gap-2 pt-2 border-t border-[#F8F5EE]">
                  <Link href={`/admin/rooms/${room.id}`} className={adminPrimaryBtnClass}>
                    Edit
                  </Link>
                  <Link
                    href={`/admin/rooms/${room.id}/preview`}
                    className={adminSecondaryBtnClass}
                  >
                    Preview
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.action === "publish"
            ? `Publish "${confirmState.room.name}"?`
            : confirmState?.action === "archive"
              ? `Archive "${confirmState.room.name}"?`
              : `Restore "${confirmState?.room.name}"?`
        }
        description={
          confirmState?.action === "publish"
            ? "This accommodation and its referenced photographs will become visible on the public website."
            : confirmState?.action === "archive"
              ? "The accommodation will be removed from public listings while preserving operational unit history."
              : "The accommodation will return to draft status."
        }
        tone={confirmState?.action === "archive" ? "danger" : "default"}
        confirmLabel={
          confirmState?.action === "publish"
            ? "Publish"
            : confirmState?.action === "archive"
              ? "Archive"
              : "Restore"
        }
        busy={Boolean(busyId)}
        onConfirm={() => void runConfirmed()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}

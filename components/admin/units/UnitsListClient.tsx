"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DoorOpen, Plus, Pencil, Power } from "lucide-react";
import type {
  AdminBookableUnitListItem,
  AdminPropertyListItem,
  AdminRoomListItem,
} from "@/lib/admin/types";
import { toggleBookableUnitActiveAction } from "@/app/(admin)/admin/units/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import {
  SearchInput,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

interface UnitsListClientProps {
  initialUnits: AdminBookableUnitListItem[];
  properties: AdminPropertyListItem[];
  rooms: AdminRoomListItem[];
  canManage: boolean;
}

export function UnitsListClient({
  initialUnits,
  properties,
  rooms,
  canManage,
}: UnitsListClientProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmUnit, setConfirmUnit] = useState<AdminBookableUnitListItem | null>(null);

  const visibleRooms = useMemo(() => {
    if (propertyFilter === "all") return rooms;
    return rooms.filter((r) => r.propertyId === propertyFilter);
  }, [rooms, propertyFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialUnits.filter((u) => {
      if (propertyFilter !== "all" && u.propertyId !== propertyFilter) return false;
      if (roomFilter !== "all" && u.roomCategoryId !== roomFilter) return false;
      if (!q) return true;
      return (
        u.unitCode.toLowerCase().includes(q) ||
        u.unitName.toLowerCase().includes(q) ||
        u.propertyName.toLowerCase().includes(q) ||
        u.roomCategoryName.toLowerCase().includes(q)
      );
    });
  }, [initialUnits, search, propertyFilter, roomFilter]);

  const handleToggle = async () => {
    if (!confirmUnit) return;
    setBusyId(confirmUnit.id);
    const res = await toggleBookableUnitActiveAction(
      confirmUnit.id,
      !confirmUnit.isActive
    );
    setBusyId(null);
    setConfirmUnit(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Update failed", description: res.error });
      return;
    }
    pushToast({
      tone: "success",
      title: confirmUnit.isActive ? "Unit deactivated" : "Unit reactivated",
    });
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Bookable Units" }]}
        title="Physical Bookable Units"
        subtitle="Verified physical apartment/room inventory mapped separately from public categories. Deactivating a unit preserves reservation history."
        actions={
          canManage ? (
            <Link href="/admin/units/new" className={adminPrimaryBtnClass}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Physical Unit</span>
            </Link>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row flex-wrap gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by unit code or name…"
          ariaLabel="Search bookable units"
        />
        <select
          aria-label="Filter by property"
          value={propertyFilter}
          onChange={(e) => {
            setPropertyFilter(e.target.value);
            setRoomFilter("all");
          }}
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
          aria-label="Filter by accommodation"
          value={roomFilter}
          onChange={(e) => setRoomFilter(e.target.value)}
          className={`${adminSelectClass} sm:w-56`}
        >
          <option value="all">All accommodations</option>
          {visibleRooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={DoorOpen}
          title={
            initialUnits.length === 0
              ? "No physical units configured yet"
              : "No units match your filters"
          }
          description={
            initialUnits.length === 0
              ? "Zero units is valid until real physical apartment inventory is verified. Add units only after confirming exact unit counts with the property owner."
              : "Try adjusting your search or filter selections."
          }
          action={
            canManage && initialUnits.length === 0 ? (
              <Link href="/admin/units/new" className={adminPrimaryBtnClass}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add First Verified Unit</span>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
                <th className="px-4 py-3">Unit Code</th>
                <th className="px-4 py-3">Unit Name</th>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Accommodation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">External Mapping</th>
                {canManage && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F5EE] text-sm">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#F8F5EE]/40">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#232923]">
                    {u.unitCode}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-[#232923]">
                    {u.unitName}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#62685F]">
                    {u.propertyName}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#62685F]">
                    {u.roomCategoryName}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.isActive ? "active" : "inactive"} />
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={u.externalMappingStatus}
                      label={
                        u.externalMappingStatus === "mapped"
                          ? "Smoobu Mapped"
                          : "Not Mapped (Phase 5)"
                      }
                    />
                  </td>
                  {canManage && (
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/units/${u.id}`}
                          className={adminSecondaryBtnClass}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => setConfirmUnit(u)}
                          title={u.isActive ? "Deactivate unit" : "Reactivate unit"}
                          className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#232923] cursor-pointer"
                        >
                          <Power className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmUnit)}
        title={
          confirmUnit?.isActive
            ? `Deactivate unit "${confirmUnit.unitCode}"?`
            : `Reactivate unit "${confirmUnit?.unitCode}"?`
        }
        description={
          confirmUnit?.isActive
            ? "Deactivating preserves all historical reservations and does not delete or modify external Smoobu/Booking.com listings."
            : "Marks this physical unit as active inventory again."
        }
        tone={confirmUnit?.isActive ? "danger" : "default"}
        confirmLabel={confirmUnit?.isActive ? "Deactivate" : "Reactivate"}
        busy={Boolean(busyId)}
        onConfirm={() => void handleToggle()}
        onCancel={() => setConfirmUnit(null)}
      />
    </div>
  );
}

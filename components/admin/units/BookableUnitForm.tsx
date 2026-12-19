"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";
import type {
  AdminBookableUnitListItem,
  AdminPropertyListItem,
  AdminRoomListItem,
} from "@/lib/admin/types";
import {
  createBookableUnitAction,
  updateBookableUnitAction,
} from "@/app/(admin)/admin/units/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import {
  ErrorBanner,
  FormField,
  FormSection,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

interface BookableUnitFormProps {
  mode: "create" | "edit";
  properties: AdminPropertyListItem[];
  rooms: AdminRoomListItem[];
  initialUnit?: AdminBookableUnitListItem;
  defaultPropertyId?: string;
  defaultRoomCategoryId?: string;
}

export function BookableUnitForm({
  mode,
  properties,
  rooms,
  initialUnit,
  defaultPropertyId,
  defaultRoomCategoryId,
}: BookableUnitFormProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [propertyId, setPropertyId] = useState(
    initialUnit?.propertyId ??
      (defaultPropertyId && properties.some((p) => p.id === defaultPropertyId)
        ? defaultPropertyId
        : properties[0]?.id ?? "")
  );

  const scopedRooms = useMemo(
    () => rooms.filter((r) => r.propertyId === propertyId),
    [rooms, propertyId]
  );

  const [roomCategoryId, setRoomCategoryId] = useState(
    initialUnit?.roomCategoryId ??
      (defaultRoomCategoryId &&
      rooms.some(
        (r) => r.id === defaultRoomCategoryId && r.propertyId === propertyId
      )
        ? defaultRoomCategoryId
        : scopedRooms[0]?.id ?? "")
  );

  const [unitCode, setUnitCode] = useState(initialUnit?.unitCode ?? "");
  const [unitName, setUnitName] = useState(initialUnit?.unitName ?? "");
  const [internalNotes, setInternalNotes] = useState(
    initialUnit?.internalNotes ?? ""
  );
  const [isActive, setIsActive] = useState(initialUnit?.isActive ?? true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePropertyChange = (nextPropId: string) => {
    setPropertyId(nextPropId);
    const firstRoom = rooms.find((r) => r.propertyId === nextPropId);
    setRoomCategoryId(firstRoom?.id ?? "");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const payload = {
      propertyId,
      roomCategoryId,
      unitCode: unitCode.trim().toUpperCase(),
      unitName: unitName.trim(),
      internalNotes: internalNotes.trim() || null,
      isActive,
    };

    const res =
      mode === "create"
        ? await createBookableUnitAction(payload)
        : await updateBookableUnitAction(initialUnit!.id, payload);

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Failed to save bookable unit.");
      return;
    }

    pushToast({
      tone: "success",
      title: mode === "create" ? "Unit created" : "Unit updated",
    });
    router.push("/admin/units");
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
      <PageHeader
        breadcrumbs={[
          { label: "Dashboard", href: "/admin" },
          { label: "Bookable Units", href: "/admin/units" },
          { label: mode === "create" ? "Add Unit" : initialUnit?.unitCode ?? "Edit" },
        ]}
        title={mode === "create" ? "Add Physical Bookable Unit" : `Edit Unit ${initialUnit?.unitCode}`}
        subtitle="Only create physical units after verifying actual apartment inventory. External Smoobu mappings are managed in Phase 5."
      />

      {error && <ErrorBanner message={error} />}

      <FormSection title="Unit Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Property" htmlFor="u-prop" required>
            <select
              id="u-prop"
              disabled={mode === "edit"}
              value={propertyId}
              onChange={(e) => handlePropertyChange(e.target.value)}
              className={adminSelectClass}
            >
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Accommodation Category" htmlFor="u-room" required>
            <select
              id="u-room"
              value={roomCategoryId}
              onChange={(e) => setRoomCategoryId(e.target.value)}
              required
              className={adminSelectClass}
            >
              {scopedRooms.length === 0 ? (
                <option value="">No rooms in this property</option>
              ) : (
                scopedRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))
              )}
            </select>
          </FormField>

          <FormField
            label="Unique Unit Code"
            htmlFor="u-code"
            required
            hint="Unique per property (e.g., STUDIO-01, APT-A)."
          >
            <input
              id="u-code"
              required
              value={unitCode}
              onChange={(e) => setUnitCode(e.target.value.toUpperCase())}
              placeholder="STUDIO-01"
              className={adminInputClass}
            />
          </FormField>

          <FormField label="Internal Unit Name" htmlFor="u-name" required>
            <input
              id="u-name"
              required
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              placeholder="e.g., Garden Studio — Ground Floor"
              className={adminInputClass}
            />
          </FormField>
        </div>

        <FormField label="Internal Notes" htmlFor="u-notes">
          <textarea
            id="u-notes"
            rows={3}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="Optional operational notes (never shown publicly)."
            className={adminTextareaClass}
          />
        </FormField>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/50 px-4 py-3 text-xs">
          <label className="inline-flex items-center gap-2 font-medium text-[#232923] cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#263E32]"
            />
            Active inventory
          </label>
          <div className="flex items-center gap-2">
            <span className="text-[#62685F]">Smoobu Mapping:</span>
            <StatusBadge
              status={initialUnit?.externalMappingStatus ?? "unmapped"}
              label={
                initialUnit?.externalMappingStatus === "mapped"
                  ? "Mapped"
                  : "Not Mapped (Phase 5)"
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !roomCategoryId}
            className={adminPrimaryBtnClass}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{submitting ? "Saving…" : mode === "create" ? "Create Unit" : "Save Changes"}</span>
          </button>
        </div>
      </FormSection>
    </form>
  );
}

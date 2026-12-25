"use client";

import { useMemo, useState } from "react";
import { Plus, Sparkles, Pencil, Archive, RotateCcw, Trash2, Save, X } from "lucide-react";
import type { AdminAmenityRow } from "@/lib/admin/phase3b-types";
import { slugify } from "@/lib/admin/validation";
import {
  createAmenityAction,
  updateAmenityAction,
  setAmenityArchivedAction,
  deleteAmenityAction,
} from "@/app/(admin)/admin/amenities/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { EntityFrenchTranslationsPanel } from "@/components/admin/ui/EntityFrenchTranslationsPanel";
import {
  FormField,
  SearchInput,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

const CATEGORIES = [
  "Room Facilities",
  "Bathroom Facilities",
  "Kitchen Facilities",
  "Internet & Connectivity",
  "Parking",
  "Outdoor Facilities",
  "Guest Services",
  "Accessibility",
  "Safety",
  "Transportation",
];

const ICONS = [
  "Wifi",
  "Wind",
  "Utensils",
  "Bath",
  "BedDouble",
  "Car",
  "Plane",
  "ShieldCheck",
  "Sparkles",
  "Trees",
  "Coffee",
  "Tv",
  "KeyRound",
];

export function AmenitiesClient({
  initialAmenities,
  isSuperAdmin,
}: {
  initialAmenities: AdminAmenityRow[];
  isSuperAdmin: boolean;
}) {
  const { pushToast } = useToast();

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [showArchived, setShowArchived] = useState(false);

  const [editing, setEditing] = useState<AdminAmenityRow | "new" | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [iconKey, setIconKey] = useState("Sparkles");
  const [scope, setScope] = useState<AdminAmenityRow["scope"]>("private");
  const [busy, setBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminAmenityRow | null>(null);

  const formatCategoryLabel = (cat: string) =>
    cat
      .replace(/[_-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase());

  const categories = useMemo(() => {
    const byKey = new Map<string, string>();
    for (const raw of [...CATEGORIES, ...initialAmenities.map((a) => a.category)]) {
      const key = raw.trim().toLowerCase();
      if (!byKey.has(key)) byKey.set(key, raw);
    }
    return Array.from(byKey.values()).sort((a, b) => a.localeCompare(b));
  }, [initialAmenities]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialAmenities.filter((a) => {
      if (!showArchived && a.isArchived) return false;
      if (catFilter !== "all" && a.category !== catFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.slug.toLowerCase().includes(q)
      );
    });
  }, [initialAmenities, search, catFilter, showArchived]);

  const openNew = () => {
    setEditing("new");
    setName("");
    setSlug("");
    setCategory(CATEGORIES[0]);
    setIconKey("Sparkles");
    setScope("private");
  };

  const openEdit = (a: AdminAmenityRow) => {
    setEditing(a);
    setName(a.name);
    setSlug(a.slug);
    setCategory(a.category);
    setIconKey(a.iconKey);
    setScope(a.scope);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      name: name.trim(),
      slug: (slug || slugify(name)).trim(),
      category: category.trim(),
      iconKey,
      scope,
    };
    const res =
      editing === "new"
        ? await createAmenityAction(payload)
        : await updateAmenityAction((editing as AdminAmenityRow).id, payload);
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    pushToast({ tone: "success", title: editing === "new" ? "Amenity created" : "Amenity updated" });
    setEditing(null);
      };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Amenities" }]}
        title="Amenities Catalogue"
        subtitle="Manage reusable facilities assigned across properties and room categories."
        actions={
          isSuperAdmin ? (
            <button type="button" onClick={openNew} className={adminPrimaryBtnClass}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Amenity</span>
            </button>
          ) : undefined
        }
      />

      <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-stretch sm:items-center">
        <SearchInput value={search} onChange={setSearch} placeholder="Search amenities…" />
        <select
          aria-label="Filter by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className={`${adminSelectClass} sm:w-56`}
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{formatCategoryLabel(c)}</option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs text-[#62685F] px-2">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="accent-[#263E32]"
          />
          Show archived
        </label>
      </div>

      {editing && isSuperAdmin && (
        <form
          onSubmit={handleSave}
          className="rounded-[6px] border border-[#263E32]/30 bg-white p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#232923]">
              {editing === "new" ? "New Amenity" : `Edit "${editing.name}"`}
            </h2>
            <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="p-1 text-[#62685F]">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <FormField label="Name" required>
              <input
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (editing === "new") setSlug(slugify(e.target.value));
                }}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Slug" required>
              <input
                required
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                className={adminInputClass}
              />
            </FormField>
            <FormField label="Category" required>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className={adminSelectClass}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="Scope">
              <select value={scope} onChange={(e) => setScope(e.target.value as AdminAmenityRow["scope"])} className={adminSelectClass}>
                <option value="private">Private (Room)</option>
                <option value="shared">Shared</option>
                <option value="on_site">On-site</option>
                <option value="service">Service</option>
                <option value="safety">Safety</option>
              </select>
            </FormField>
            <FormField label="Icon">
              <select value={iconKey} onChange={(e) => setIconKey(e.target.value)} className={adminSelectClass}>
                {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </FormField>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className={adminSecondaryBtnClass}>Cancel</button>
            <button type="submit" disabled={busy} className={adminPrimaryBtnClass}>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy ? "Saving…" : "Save Amenity"}</span>
            </button>
          </div>
          <EntityFrenchTranslationsPanel
            entityType="amenity"
            entityId={editing === "new" ? null : editing.id}
            title="Amenity French Translation (FR)"
            canPublish={isSuperAdmin}
            fields={[{ fieldName: "name", label: "Amenity Name", enValue: name }]}
          />
        </form>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No amenities match your filter"
          description="Add a new amenity or adjust your search and category filter."
        />
      ) : (
        <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
                <th className="px-4 py-3">Amenity</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Scope</th>
                <th className="px-4 py-3">Usage</th>
                <th className="px-4 py-3">Status</th>
                {isSuperAdmin && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F5EE] text-xs">
              {filtered.map((a) => {
                const used = a.propertyUsageCount + a.roomUsageCount;
                return (
                  <tr key={a.id} className="hover:bg-[#F8F5EE]/40">
                    <td className="px-4 py-3 font-semibold text-[#232923]">{a.name}</td>
                    <td className="px-4 py-3 text-[#62685F]">{a.category}</td>
                    <td className="px-4 py-3 capitalize text-[#62685F]">{a.scope.replace("_", " ")}</td>
                    <td className="px-4 py-3 text-[#232923]">
                      {a.propertyUsageCount} prop &middot; {a.roomUsageCount} rooms
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.isArchived ? "archived" : "active"} />
                    </td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => openEdit(a)} title="Edit" className="p-1.5 rounded text-[#263E32] hover:bg-[#F8F5EE] cursor-pointer">
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              const r = await setAmenityArchivedAction(a.id, !a.isArchived);
                              if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                              else {
                                pushToast({ tone: "success", title: a.isArchived ? "Restored" : "Archived" });
                                                              }
                            }}
                            title={a.isArchived ? "Restore" : "Archive"}
                            className="p-1.5 rounded text-[#62685F] hover:bg-[#F8F5EE] cursor-pointer"
                          >
                            {a.isArchived ? <RotateCcw className="h-4 w-4" aria-hidden="true" /> : <Archive className="h-4 w-4" aria-hidden="true" />}
                          </button>
                          <button
                            type="button"
                            disabled={used > 0}
                            onClick={() => setDeleteTarget(a)}
                            title={used > 0 ? "Cannot delete while referenced" : "Delete"}
                            className="p-1.5 rounded text-[#9E3A2A] hover:bg-[#9E3A2A]/10 disabled:opacity-30 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This permanently removes the unused amenity from the global catalogue."
        tone="danger"
        confirmLabel="Delete"
        busy={busy}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setBusy(true);
          const r = await deleteAmenityAction(deleteTarget.id);
          setBusy(false);
          setDeleteTarget(null);
          if (!r.ok) pushToast({ tone: "error", title: "Cannot delete", description: r.error });
          else {
            pushToast({ tone: "success", title: "Amenity deleted" });
                      }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

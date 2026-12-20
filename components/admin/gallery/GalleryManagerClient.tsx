"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { ArrowUp, ArrowDown, Plus, Send, EyeOff, Trash2, Eye } from "lucide-react";
import type { AdminMediaAssetItem, AdminPropertyListItem } from "@/lib/admin/types";
import type { AdminGalleryCategoryRow, AdminGalleryItemRow } from "@/lib/admin/phase3b-types";
import { slugify } from "@/lib/admin/validation";
import {
  addGalleryItemAction,
  createGalleryCategoryAction,
  publishGalleryItemAction,
  removeGalleryItemAction,
  reorderGalleryItemsAction,
  updateGalleryCategoryAction,
} from "@/app/(admin)/admin/gallery/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { TabBar, adminInputClass, adminPrimaryBtnClass, adminSecondaryBtnClass } from "@/components/admin/ui/FormPrimitives";
import { useToast } from "@/components/admin/ui/ToastProvider";

const MediaPickerModal = dynamic(
  () => import("@/components/admin/ui/MediaPickerModal").then((m) => m.MediaPickerModal),
  { ssr: false }
);

export function GalleryManagerClient({
  initialCategories,
  initialItems,
  properties,
  mediaLibrary,
  isSuperAdmin,
  canPublish,
}: {
  initialCategories: AdminGalleryCategoryRow[];
  initialItems: AdminGalleryItemRow[];
  properties: AdminPropertyListItem[];
  mediaLibrary: AdminMediaAssetItem[];
  isSuperAdmin: boolean;
  canPublish: boolean;
}) {
  const { pushToast } = useToast();

  const [tab, setTab] = useState<"items" | "categories">("items");
  const [items, setItems] = useState(initialItems);
  const [prevInitialItems, setPrevInitialItems] = useState(initialItems);
  if (prevInitialItems !== initialItems) {
    setPrevInitialItems(initialItems);
    setItems(initialItems);
  }
  const [assets, setAssets] = useState(mediaLibrary);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [busy, setBusy] = useState(false);

  const moveItem = async (idx: number, delta: number) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setItems(copy);
    const res = await reorderGalleryItemsAction(copy.map((i) => i.id));
    if (!res.ok) pushToast({ tone: "error", title: "Reorder failed", description: res.error });
    else pushToast({ tone: "success", title: "Gallery order saved" });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Gallery" }]}
        title="Gallery Curation"
        subtitle="Curate public gallery items and categories separately from the central media library. Removing an item never deletes the underlying file."
        actions={
          <button type="button" onClick={() => setPickerOpen(true)} className={adminPrimaryBtnClass}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add from Media Library</span>
          </button>
        }
      />

      <TabBar
        tabs={[
          { id: "items", label: "Gallery Items", count: items.length },
          { id: "categories", label: "Categories", count: initialCategories.length },
        ]}
        active={tab}
        onChange={setTab}
      />

      {tab === "items" && (
        <ul className="space-y-2.5">
          {items.map((item, idx) => (
            <li
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[6px] border border-[#E6D4B7] bg-white p-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-14 w-20 rounded-[4px] bg-[#F8F5EE] overflow-hidden shrink-0">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.imageAlt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  ) : null}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#232923]">
                    {item.caption || item.imageAlt}
                  </p>
                  <p className="truncate text-xs text-[#62685F]">
                    {[item.galleryCategoryName, item.propertyName, item.roomCategoryName]
                      .filter(Boolean)
                      .join(" · ") || "Uncategorized"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <StatusBadge status={item.status} />
                <button type="button" disabled={idx === 0} onClick={() => void moveItem(idx, -1)} aria-label="Move up" className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded disabled:opacity-30 cursor-pointer">
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" disabled={idx === items.length - 1} onClick={() => void moveItem(idx, 1)} aria-label="Move down" className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded disabled:opacity-30 cursor-pointer">
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                {canPublish && (
                  <button
                    type="button"
                    onClick={async () => {
                      const pub = item.status !== "published";
                      const res = await publishGalleryItemAction(item.id, pub);
                      if (!res.ok) pushToast({ tone: "error", title: "Failed", description: res.error });
                      else {
                        setItems((prev) => prev.map((x) => (x.id === item.id ? { ...x, status: pub ? "published" : "draft" } : x)));
                        pushToast({ tone: "success", title: pub ? "Published" : "Moved to draft" });
                      }
                    }}
                    title={item.status === "published" ? "Unpublish" : "Publish"}
                    className="p-1.5 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer"
                  >
                    {item.status === "published" ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const res = await removeGalleryItemAction(item.id);
                    if (!res.ok) pushToast({ tone: "error", title: "Failed", description: res.error });
                    else {
                      setItems((prev) => prev.filter((x) => x.id !== item.id));
                      pushToast({ tone: "success", title: "Removed from gallery (file preserved)" });
                    }
                  }}
                  title="Remove from gallery"
                  className="p-1.5 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === "categories" && (
        <div className="space-y-4">
          {isSuperAdmin && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newCatName.trim()) return;
                setBusy(true);
                const r = await createGalleryCategoryAction({
                  name: newCatName.trim(),
                  slug: slugify(newCatName),
                  sortOrder: initialCategories.length,
                  isVisible: true,
                });
                setBusy(false);
                if (!r.ok) pushToast({ tone: "error", title: "Failed", description: r.error });
                else {
                  setNewCatName("");
                  pushToast({ tone: "success", title: "Category created" });
                }
              }}
              className="flex gap-2 max-w-md"
            >
              <input
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="New category name…"
                className={adminInputClass}
              />
              <button type="submit" disabled={busy} className={adminPrimaryBtnClass}>
                Add
              </button>
            </form>
          )}
          <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] uppercase tracking-[0.08em] text-[#62685F]">
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Visibility</th>
                  {isSuperAdmin && <th className="px-4 py-3 text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F8F5EE]">
                {initialCategories.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold text-[#232923]">{c.name}</td>
                    <td className="px-4 py-3 text-[#62685F]">{c.itemCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={c.isVisible ? "active" : "inactive"} label={c.isVisible ? "Visible" : "Hidden"} />
                    </td>
                    {isSuperAdmin && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            await updateGalleryCategoryAction(c.id, { isVisible: !c.isVisible });
                          }}
                          className={adminSecondaryBtnClass}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{c.isVisible ? "Hide" : "Show"}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {properties[0] && (
        <MediaPickerModal
          open={pickerOpen}
          title="Add Photographs to Gallery"
          propertyId={properties[0].id}
          assets={assets}
          multiple
          onClose={() => setPickerOpen(false)}
          onAssetUploaded={(a) => setAssets((prev) => [a, ...prev])}
          onSelect={async (chosen) => {
            await Promise.all(
              chosen.map((a, i) =>
                addGalleryItemAction({
                  mediaAssetId: a.id,
                  propertyId: a.propertyId ?? properties[0].id,
                  roomCategoryId: null,
                  galleryCategoryId: initialCategories[0]?.id ?? null,
                  caption: a.caption ?? a.altText ?? null,
                  isFeatured: false,
                  sortOrder: items.length + i,
                })
              )
            );
            pushToast({ tone: "success", title: `Added ${chosen.length} draft item(s)` });
          }}
        />
      )}
    </div>
  );
}

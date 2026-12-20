"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  Grid,
  List,
  Image as ImageIcon,
  Save,
  Send,
  Trash2,
  X,
  Upload,
} from "lucide-react";
import type {
  AdminMediaAssetItem,
  AdminPropertyListItem,
  AdminRoomListItem,
  MediaUsageEntry,
} from "@/lib/admin/types";
import {
  deleteMediaAssetAction,
  getMediaUsageAction,
  publishMediaAssetAction,
  updateMediaMetadataAction,
} from "@/app/(admin)/admin/media/actions";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { EmptyState } from "@/components/admin/ui/EmptyState";
import { ConfirmDialog } from "@/components/admin/ui/ConfirmDialog";
import { useToast } from "@/components/admin/ui/ToastProvider";
import {
  FormField,
  LoadingSkeleton,
  Pagination,
  SearchInput,
  adminDangerBtnClass,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminSelectClass,
} from "@/components/admin/ui/FormPrimitives";

const MediaUploader = dynamic(
  () => import("@/components/admin/ui/MediaUploader").then((m) => m.MediaUploader),
  { ssr: false, loading: () => <LoadingSkeleton rows={2} /> }
);

const MEDIA_PAGE_SIZE = 24;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

interface MediaLibraryClientProps {
  initialAssets: AdminMediaAssetItem[];
  properties: AdminPropertyListItem[];
  rooms: AdminRoomListItem[];
  canPublish: boolean;
}

export function MediaLibraryClient({
  initialAssets,
  properties,
  rooms,
  canPublish,
}: MediaLibraryClientProps) {
  const { pushToast } = useToast();

  const [assets, setAssets] = useState<AdminMediaAssetItem[]>(initialAssets);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [showUploader, setShowUploader] = useState(false);
  const [uploadPropertyId, setUploadPropertyId] = useState(properties[0]?.id ?? "");

  const [search, setSearch] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [visibilityFilter, setVisibilityFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [selected, setSelected] = useState<AdminMediaAssetItem | null>(null);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [focalX, setFocalX] = useState<string>("50");
  const [focalY, setFocalY] = useState<string>("50");
  const [usage, setUsage] = useState<MediaUsageEntry[]>([]);
  const [loadingUsage, setLoadingUsage] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (propertyFilter !== "all" && a.propertyId !== propertyFilter) return false;
      if (roomFilter !== "all" && a.roomCategoryId !== roomFilter) return false;
      if (visibilityFilter !== "all" && a.visibility !== visibilityFilter) return false;
      if (!q) return true;
      return (
        a.altText.toLowerCase().includes(q) ||
        (a.caption ?? "").toLowerCase().includes(q) ||
        a.storagePath.toLowerCase().includes(q)
      );
    });
  }, [assets, search, propertyFilter, roomFilter, visibilityFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / MEDIA_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(
    () =>
      filtered.slice(
        (safePage - 1) * MEDIA_PAGE_SIZE,
        safePage * MEDIA_PAGE_SIZE
      ),
    [filtered, safePage]
  );

  const openInspector = async (asset: AdminMediaAssetItem) => {
    setSelected(asset);
    setAltText(asset.altText);
    setCaption(asset.caption ?? "");
    setFocalX(String(asset.focalPoint?.x ?? 50));
    setFocalY(String(asset.focalPoint?.y ?? 50));
    setUsage([]);
    setLoadingUsage(true);
    const res = await getMediaUsageAction(asset.id);
    setLoadingUsage(false);
    if (res.ok && res.data) setUsage(res.data);
  };

  const handleSaveMeta = async () => {
    if (!selected) return;
    setBusy(true);
    const fx = Number(focalX);
    const fy = Number(focalY);
    const focalPoint =
      Number.isFinite(fx) && Number.isFinite(fy)
        ? { x: Math.min(100, Math.max(0, fx)), y: Math.min(100, Math.max(0, fy)) }
        : null;
    const res = await updateMediaMetadataAction(selected.id, {
      altText: altText.trim(),
      caption: caption.trim() || null,
      focalPoint,
    });
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return;
    }
    setAssets((prev) =>
      prev.map((a) =>
        a.id === selected.id
          ? { ...a, altText: altText.trim(), caption: caption.trim() || null, focalPoint }
          : a
      )
    );
    setSelected((prev) =>
      prev ? { ...prev, altText: altText.trim(), caption: caption.trim() || null, focalPoint } : prev
    );
    pushToast({ tone: "success", title: "Media metadata updated" });
  };

  const handlePublish = async () => {
    if (!selected) return;
    setBusy(true);
    const res = await publishMediaAssetAction(selected.id);
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Publish failed", description: res.error });
      return;
    }
    const pubUrl = res.data?.publicUrl ?? selected.previewUrl;
    setAssets((prev) =>
      prev.map((a) =>
        a.id === selected.id
          ? {
              ...a,
              visibility: "public_published",
              storageBucket: "public-media",
              publicUrl: pubUrl,
              previewUrl: pubUrl,
            }
          : a
      )
    );
    setSelected((prev) =>
      prev
        ? {
            ...prev,
            visibility: "public_published",
            storageBucket: "public-media",
            publicUrl: pubUrl,
            previewUrl: pubUrl,
          }
        : prev
    );
    pushToast({ tone: "success", title: "Image promoted to public storage" });
  };

  const handleDelete = async () => {
    if (!selected) return;
    setConfirmDelete(false);
    setBusy(true);
    const res = await deleteMediaAssetAction(selected.id);
    setBusy(false);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Cannot delete image", description: res.error });
      return;
    }
    setAssets((prev) => prev.filter((a) => a.id !== selected.id));
    setSelected(null);
    pushToast({ tone: "success", title: "Image deleted" });
  };

  const hasPublishedUsage = usage.some((u) => u.isPublished);

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={[{ label: "Dashboard", href: "/admin" }, { label: "Media Library" }]}
        title="Media Library"
        subtitle="Upload private draft photographs, review usage across properties and rooms, and safely promote assets to public storage."
        actions={
          <button
            type="button"
            onClick={() => setShowUploader((v) => !v)}
            className={adminPrimaryBtnClass}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{showUploader ? "Hide Uploader" : "Upload Photos"}</span>
          </button>
        }
      />

      {showUploader && (
        <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="sm:w-72">
              <FormField label="Assign to Property" htmlFor="upload-prop" required>
                <select
                  id="upload-prop"
                  value={uploadPropertyId}
                  onChange={(e) => setUploadPropertyId(e.target.value)}
                  className={adminSelectClass}
                >
                  {properties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>
            <p className="text-xs text-[#62685F] pb-2">
              Files are stored securely inside <code className="text-[11px]">private-draft-media</code> until published.
            </p>
          </div>
          <MediaUploader
            propertyId={uploadPropertyId}
            onUploaded={(asset) => {
              const prop = properties.find((p) => p.id === asset.propertyId);
              setAssets((prev) => [
                { ...asset, propertyName: prop?.name ?? null },
                ...prev,
              ]);
              pushToast({ tone: "success", title: "Photograph uploaded to Private Draft" });
            }}
          />
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
        <SearchInput
          value={search}
          onChange={(next) => {
            setSearch(next);
            setPage(1);
          }}
          placeholder="Search alt text, caption, or filename…"
          ariaLabel="Search media assets"
        />
        <select
          aria-label="Filter by property"
          value={propertyFilter}
          onChange={(e) => {
            setPropertyFilter(e.target.value);
            setRoomFilter("all");
            setPage(1);
          }}
          className={`${adminSelectClass} sm:w-48`}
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
          onChange={(e) => {
            setRoomFilter(e.target.value);
            setPage(1);
          }}
          className={`${adminSelectClass} sm:w-48`}
        >
          <option value="all">All accommodations</option>
          {rooms
            .filter((r) => propertyFilter === "all" || r.propertyId === propertyFilter)
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
        </select>
        <select
          aria-label="Filter by visibility"
          value={visibilityFilter}
          onChange={(e) => {
            setVisibilityFilter(e.target.value);
            setPage(1);
          }}
          className={`${adminSelectClass} sm:w-44`}
        >
          <option value="all">All visibility</option>
          <option value="public_published">Public</option>
          <option value="private_draft">Private Draft</option>
        </select>
        <div className="inline-flex rounded-[4px] border border-[#D8CBB3] bg-white p-0.5 self-start">
          <button
            type="button"
            onClick={() => setView("grid")}
            aria-label="Grid view"
            className={`rounded-[3px] p-2 cursor-pointer ${
              view === "grid" ? "bg-[#263E32] text-[#F8F5EE]" : "text-[#62685F]"
            }`}
          >
            <Grid className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setView("list")}
            aria-label="List view"
            className={`rounded-[3px] p-2 cursor-pointer ${
              view === "list" ? "bg-[#263E32] text-[#F8F5EE]" : "text-[#62685F]"
            }`}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className={selected ? "lg:col-span-8" : "lg:col-span-12"}>
          {filtered.length === 0 ? (
            <EmptyState
              icon={ImageIcon}
              title="No matching photographs"
              description="Adjust your search or upload new photographs to the library."
            />
          ) : view === "grid" ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {paginated.map((asset) => {
                  const isSelected = selected?.id === asset.id;
                  return (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => void openInspector(asset)}
                      className={`group overflow-hidden rounded-[6px] border text-left bg-white transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] ${
                        isSelected
                          ? "border-[#263E32] ring-2 ring-[#263E32]"
                          : "border-[#E6D4B7] hover:border-[#263E32]/50"
                      }`}
                    >
                      <div className="aspect-[4/3] w-full bg-[#F8F5EE] overflow-hidden">
                        {asset.previewUrl ? (
                          <img
                            src={asset.previewUrl}
                            alt={asset.altText || "Media asset"}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-[#62685F]">
                            <ImageIcon className="h-6 w-6 opacity-35" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 space-y-1">
                        <p className="truncate text-xs font-medium text-[#232923]">
                          {asset.altText || asset.storagePath.split("/").pop()}
                        </p>
                        <div className="flex items-center justify-between gap-1">
                          <StatusBadge
                            status={asset.visibility}
                            label={asset.sourceType === "local_static" ? "Static" : undefined}
                          />
                          <span className="text-[10px] text-[#62685F]">
                            {formatBytes(asset.sizeBytes)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-[6px] border border-[#E6D4B7] bg-white">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6D4B7] bg-[#F8F5EE]/60 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#62685F]">
                      <th className="px-4 py-3">Asset</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Visibility</th>
                      <th className="px-4 py-3">Dimensions</th>
                      <th className="px-4 py-3">Size</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F8F5EE] text-xs">
                    {paginated.map((asset) => (
                      <tr
                        key={asset.id}
                        onClick={() => void openInspector(asset)}
                        className={`cursor-pointer hover:bg-[#F8F5EE]/50 ${
                          selected?.id === asset.id ? "bg-[#E6D4B7]/25" : ""
                        }`}
                      >
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-12 rounded-[3px] bg-[#F8F5EE] overflow-hidden shrink-0">
                              {asset.previewUrl ? (
                                <img
                                  src={asset.previewUrl}
                                  alt={asset.altText || ""}
                                  loading="lazy"
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              ) : null}
                            </div>
                            <span className="font-medium text-[#232923] truncate max-w-[220px]">
                              {asset.altText || asset.storagePath.split("/").pop()}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-[#62685F]">
                          {asset.propertyName || "Global"}
                        </td>
                        <td className="px-4 py-2.5">
                          <StatusBadge
                            status={asset.visibility}
                            label={asset.sourceType === "local_static" ? "Static" : undefined}
                          />
                        </td>
                        <td className="px-4 py-2.5 text-[#62685F]">
                          {asset.width && asset.height
                            ? `${asset.width}×${asset.height}`
                            : "—"}
                        </td>
                        <td className="px-4 py-2.5 text-[#62685F]">
                          {formatBytes(asset.sizeBytes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={safePage}
                totalPages={totalPages}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>

        {/* Inspector Drawer / Side Panel */}
        {selected && (
          <aside className="lg:col-span-4 rounded-[6px] border border-[#E6D4B7] bg-white p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F8F5EE]">
              <h2 className="text-sm font-semibold text-[#232923]">Asset Details</h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close asset details"
                className="p-1 text-[#62685F] hover:text-[#232923] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="aspect-[16/10] w-full overflow-hidden rounded-[4px] bg-[#F8F5EE]">
              {selected.previewUrl ? (
                <img
                  src={selected.previewUrl}
                  alt={selected.altText || "Preview"}
                  className="h-full w-full object-cover"
                />
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-[#62685F]">
              <div>
                <p className="font-semibold text-[#232923]">Visibility</p>
                <StatusBadge
                  status={selected.visibility}
                  label={selected.sourceType === "local_static" ? "Static Asset" : undefined}
                />
              </div>
              <div>
                <p className="font-semibold text-[#232923]">File Size</p>
                <p>{formatBytes(selected.sizeBytes)}</p>
              </div>
              <div>
                <p className="font-semibold text-[#232923]">Dimensions</p>
                <p>
                  {selected.width && selected.height
                    ? `${selected.width} × ${selected.height}px`
                    : "Not recorded"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-[#232923]">MIME Type</p>
                <p>{selected.mimeType}</p>
              </div>
            </div>

            <FormField label="Alternative Text" htmlFor="m-alt">
              <input
                id="m-alt"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                className={adminInputClass}
              />
            </FormField>

            <FormField label="Caption" htmlFor="m-cap">
              <input
                id="m-cap"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className={adminInputClass}
              />
            </FormField>

            <div className="grid grid-cols-2 gap-2">
              <FormField label="Focal X (%)" htmlFor="m-fx">
                <input
                  id="m-fx"
                  type="number"
                  min={0}
                  max={100}
                  value={focalX}
                  onChange={(e) => setFocalX(e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Focal Y (%)" htmlFor="m-fy">
                <input
                  id="m-fy"
                  type="number"
                  min={0}
                  max={100}
                  value={focalY}
                  onChange={(e) => setFocalY(e.target.value)}
                  className={adminInputClass}
                />
              </FormField>
            </div>

            {/* Usage Locations */}
            <div className="space-y-1.5 pt-2 border-t border-[#F8F5EE]">
              <p className="text-xs font-semibold text-[#232923]">Usage Locations</p>
              {loadingUsage ? (
                <p className="text-[11px] text-[#62685F]">Checking references…</p>
              ) : usage.length === 0 ? (
                <p className="text-[11px] text-[#62685F]">Not referenced by any content yet.</p>
              ) : (
                <ul className="space-y-1 text-[11px]">
                  {usage.map((u, idx) => (
                    <li key={idx} className="flex items-center justify-between gap-2">
                      <span className="truncate text-[#232923]">{u.label}</span>
                      <StatusBadge
                        status={u.isPublished ? "published" : "draft"}
                        label={u.isPublished ? "Live" : "Draft"}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveMeta()}
                className={adminPrimaryBtnClass}
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save Metadata</span>
              </button>

              {canPublish &&
                selected.sourceType === "supabase_storage" &&
                selected.visibility === "private_draft" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handlePublish()}
                    className={adminSecondaryBtnClass}
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Publish to Public</span>
                  </button>
                )}

              {selected.sourceType === "supabase_storage" && (
                <button
                  type="button"
                  disabled={busy || hasPublishedUsage || usage.length > 0}
                  onClick={() => setConfirmDelete(true)}
                  title={
                    hasPublishedUsage
                      ? "Cannot delete an image used by published content"
                      : usage.length > 0
                        ? "Remove references before deleting"
                        : "Delete asset"
                  }
                  className={adminDangerBtnClass}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            {selected.sourceType === "local_static" && (
              <p className="text-[11px] text-[#62685F] leading-[1.45]">
                This is a repository static asset and cannot be deleted from the browser.
                Upload a new photo and replace the reference inside the property or room editor.
              </p>
            )}
          </aside>
        )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete media asset?"
        description="This permanently removes the database record and backing Storage object. Assets referenced by published content are protected."
        tone="danger"
        confirmLabel="Delete Asset"
        busy={busy}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

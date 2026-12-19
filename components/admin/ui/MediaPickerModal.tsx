"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ImageIcon, X } from "lucide-react";
import type { AdminMediaAssetItem } from "@/lib/admin/types";
import { StatusBadge } from "./StatusBadge";
import {
  SearchInput,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
} from "./FormPrimitives";
import { MediaUploader } from "./MediaUploader";

interface MediaPickerModalProps {
  open: boolean;
  title?: string;
  propertyId: string;
  roomCategoryId?: string | null;
  assets: AdminMediaAssetItem[];
  multiple?: boolean;
  selectedIds?: string[];
  onClose: () => void;
  onSelect: (selected: AdminMediaAssetItem[]) => void;
  onAssetUploaded?: (asset: AdminMediaAssetItem) => void;
}

export function MediaPickerModal(props: MediaPickerModalProps) {
  if (!props.open) return null;
  const resetKey = `${props.title ?? ""}-${props.selectedIds?.join(",") ?? ""}`;
  return <MediaPickerModalInner key={resetKey} {...props} />;
}

function MediaPickerModalInner({
  title = "Select Photograph",
  propertyId,
  roomCategoryId,
  assets,
  multiple = false,
  selectedIds = [],
  onClose,
  onSelect,
  onAssetUploaded,
}: MediaPickerModalProps) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<string>>(() => new Set(selectedIds));
  const [uploadedAssets, setUploadedAssets] = useState<AdminMediaAssetItem[]>([]);

  const localAssets = useMemo(() => {
    const existingIds = new Set(assets.map((a) => a.id));
    return [...uploadedAssets.filter((u) => !existingIds.has(u.id)), ...assets];
  }, [uploadedAssets, assets]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return localAssets.filter((a) => {
      if (!q) return true;
      return (
        a.altText.toLowerCase().includes(q) ||
        (a.caption ?? "").toLowerCase().includes(q) ||
        a.storagePath.toLowerCase().includes(q)
      );
    });
  }, [localAssets, search]);

  const toggleAsset = (id: string) => {
    setPicked((prev) => {
      if (!multiple) return new Set([id]);
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirm = () => {
    const chosen = localAssets.filter((a) => picked.has(a.id));
    onSelect(chosen);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0 bg-[#14231C]/60" onClick={onClose} />
      <div className="relative z-10 flex max-h-[88vh] w-full max-w-4xl flex-col rounded-[6px] border border-[#E6D4B7] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E6D4B7] px-5 py-4">
          <h2 className="text-base font-semibold text-[#232923]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media selector"
            className="rounded p-1.5 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#232923] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[#F8F5EE] px-5 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab("library")}
              className={`rounded-[4px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "library"
                  ? "bg-[#263E32] text-[#F8F5EE]"
                  : "text-[#62685F] hover:bg-[#F8F5EE]"
              }`}
            >
              Media Library ({localAssets.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("upload")}
              className={`rounded-[4px] px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "upload"
                  ? "bg-[#263E32] text-[#F8F5EE]"
                  : "text-[#62685F] hover:bg-[#F8F5EE]"
              }`}
            >
              Upload New
            </button>
          </div>
          {tab === "library" && (
            <div className="w-full max-w-xs">
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Search alt text or file…"
                ariaLabel="Search media library"
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {tab === "upload" ? (
            <MediaUploader
              propertyId={propertyId}
              roomCategoryId={roomCategoryId}
              onUploaded={(asset) => {
                setUploadedAssets((prev) => [asset, ...prev]);
                setPicked((prev) =>
                  multiple ? new Set([...prev, asset.id]) : new Set([asset.id])
                );
                if (onAssetUploaded) onAssetUploaded(asset);
                setTab("library");
              }}
            />
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-[#62685F]">
              <ImageIcon className="h-8 w-8 mb-2 opacity-40" aria-hidden="true" />
              <p className="text-sm font-medium text-[#232923]">No matching photographs</p>
              <p className="text-xs mt-1">Try another search or upload a new photograph.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {filtered.map((asset) => {
                const isSelected = picked.has(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleAsset(asset.id)}
                    className={`group relative overflow-hidden rounded-[6px] border text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] ${
                      isSelected
                        ? "border-[#263E32] ring-2 ring-[#263E32]"
                        : "border-[#E6D4B7] hover:border-[#263E32]/50"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full bg-[#F8F5EE]">
                      {asset.previewUrl ? (
                        <img
                          src={asset.previewUrl}
                          alt={asset.altText || "Media preview"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[#62685F]">
                          <ImageIcon className="h-6 w-6 opacity-40" aria-hidden="true" />
                        </div>
                      )}
                      {isSelected && (
                        <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#263E32] text-[#F8F5EE]">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="p-2 space-y-1 bg-white">
                      <p className="truncate text-[11px] font-medium text-[#232923]">
                        {asset.altText || asset.storagePath.split("/").pop()}
                      </p>
                      <StatusBadge
                        status={asset.visibility}
                        label={asset.sourceType === "local_static" ? "Static" : undefined}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#E6D4B7] px-5 py-3 bg-[#F8F5EE]/50">
          <p className="text-xs text-[#62685F]">
            {picked.size} {picked.size === 1 ? "photograph" : "photographs"} selected
          </p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onClose} className={adminSecondaryBtnClass}>
              Cancel
            </button>
            <button
              type="button"
              disabled={picked.size === 0}
              onClick={handleConfirm}
              className={adminPrimaryBtnClass}
            >
              Use Selected
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

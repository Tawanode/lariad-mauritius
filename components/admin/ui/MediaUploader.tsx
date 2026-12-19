"use client";

import { useRef, useState } from "react";
import {
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  X,
  Loader2,
} from "lucide-react";
import type { AdminMediaAssetItem } from "@/lib/admin/types";
import { MAX_MEDIA_FILE_BYTES } from "@/lib/admin/validation";

interface UploadEntry {
  id: string;
  file: File;
  status: "queued" | "uploading" | "done" | "error" | "cancelled";
  progress: number;
  error?: string;
  xhr?: XMLHttpRequest;
  previewObjectUrl?: string;
}

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

/**
 * Client-side Canvas resize/compression (pure browser API, zero Node-native deps).
 * Converts oversized photos (> 2000px wide or > 1.5 MB) to optimized WebP before upload.
 */
async function preprocessImage(
  file: File
): Promise<{ file: File; width: number | null; height: number | null }> {
  return new Promise((resolve) => {
    const img = new Image();
    const objUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objUrl);
      const origW = img.naturalWidth || 0;
      const origH = img.naturalHeight || 0;

      const maxDim = 2000;
      const needsResize = origW > maxDim || origH > maxDim;
      const needsCompress =
        file.size > 1.5 * 1024 * 1024 && file.type !== "image/avif";

      if (!needsResize && !needsCompress) {
        resolve({ file, width: origW || null, height: origH || null });
        return;
      }

      const scale = needsResize
        ? Math.min(maxDim / origW, maxDim / origH, 1)
        : 1;
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve({ file, width: origW || null, height: origH || null });
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve({ file, width: origW || null, height: origH || null });
            return;
          }
          const base = file.name.replace(/\.[^.]+$/, "");
          const optimized = new File([blob], `${base}.webp`, {
            type: "image/webp",
          });
          resolve({ file: optimized, width: targetW, height: targetH });
        },
        "image/webp",
        0.84
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objUrl);
      resolve({ file, width: null, height: null });
    };

    img.src = objUrl;
  });
}

interface MediaUploaderProps {
  propertyId: string;
  roomCategoryId?: string | null;
  altTextDefault?: string;
  onUploaded?: (asset: AdminMediaAssetItem) => void;
  compact?: boolean;
}

export function MediaUploader({
  propertyId,
  roomCategoryId,
  altTextDefault = "",
  onUploaded,
  compact = false,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [entries, setEntries] = useState<UploadEntry[]>([]);

  const updateEntry = (id: string, patch: Partial<UploadEntry>) => {
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, ...patch } : e))
    );
  };

  const runUpload = async (entryId: string, originalFile: File) => {
    if (!propertyId) {
      updateEntry(entryId, {
        status: "error",
        error: "Select a property before uploading.",
      });
      return;
    }

    if (!ACCEPTED_TYPES.has(originalFile.type)) {
      updateEntry(entryId, {
        status: "error",
        error: "Unsupported file type. Use JPEG, PNG, WebP, or AVIF.",
      });
      return;
    }

    updateEntry(entryId, { status: "uploading", progress: 5, error: undefined });

    const { file, width, height } = await preprocessImage(originalFile);

    if (file.size > MAX_MEDIA_FILE_BYTES) {
      updateEntry(entryId, {
        status: "error",
        error: "File exceeds the 8 MB limit even after optimization.",
      });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("propertyId", propertyId);
    if (roomCategoryId) formData.append("roomCategoryId", roomCategoryId);
    if (altTextDefault) formData.append("altText", altTextDefault);
    if (width) formData.append("width", String(width));
    if (height) formData.append("height", String(height));

    const xhr = new XMLHttpRequest();
    updateEntry(entryId, { xhr });

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        const pct = Math.min(95, Math.round((evt.loaded / evt.total) * 100));
        updateEntry(entryId, { progress: pct });
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const json = JSON.parse(xhr.responseText) as {
            asset?: AdminMediaAssetItem;
          };
          updateEntry(entryId, { status: "done", progress: 100, xhr: undefined });
          if (json.asset && onUploaded) onUploaded(json.asset);
        } catch {
          updateEntry(entryId, {
            status: "error",
            error: "Unexpected server response.",
            xhr: undefined,
          });
        }
      } else {
        let message = `Upload failed (${xhr.status})`;
        try {
          const errJson = JSON.parse(xhr.responseText) as { error?: string };
          if (errJson.error) message = errJson.error;
        } catch {
          // ignore parse error
        }
        updateEntry(entryId, { status: "error", error: message, xhr: undefined });
      }
    };

    xhr.onerror = () => {
      updateEntry(entryId, {
        status: "error",
        error: "Network error while uploading.",
        xhr: undefined,
      });
    };

    xhr.onabort = () => {
      updateEntry(entryId, { status: "cancelled", xhr: undefined });
    };

    xhr.open("POST", "/api/admin/media/upload");
    xhr.send(formData);
  };

  const enqueueFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const created: UploadEntry[] = files.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      status: "queued",
      progress: 0,
      previewObjectUrl: ACCEPTED_TYPES.has(file.type)
        ? URL.createObjectURL(file)
        : undefined,
    }));
    setEntries((prev) => [...created, ...prev].slice(0, 20));
    for (const entry of created) {
      void runUpload(entry.id, entry.file);
    }
  };

  const cancelEntry = (entry: UploadEntry) => {
    if (entry.xhr) entry.xhr.abort();
  };

  const removeEntry = (entry: UploadEntry) => {
    if (entry.previewObjectUrl) URL.revokeObjectURL(entry.previewObjectUrl);
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          enqueueFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-[6px] border-2 border-dashed transition-colors cursor-pointer text-center ${
          compact ? "px-4 py-5" : "px-6 py-8"
        } ${
          dragOver
            ? "border-[#263E32] bg-[#263E32]/[0.05]"
            : "border-[#C9B18A] bg-[#F8F5EE]/55 hover:border-[#263E32]/60"
        }`}
      >
        <UploadCloud
          className="h-7 w-7 text-[#263E32] mb-2"
          aria-hidden="true"
        />
        <p className="text-xs sm:text-sm font-semibold text-[#232923]">
          Drop photographs here or click to browse
        </p>
        <p className="mt-1 text-[11px] text-[#62685F]">
          JPEG, PNG, WebP, or AVIF &middot; Up to 8 MB each &middot; Uploaded securely as Private Draft
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          className="hidden"
          onChange={(e) => {
            enqueueFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {entries.length > 0 && (
        <ul className="space-y-2">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center gap-3 rounded-[4px] border border-[#E6D4B7] bg-white p-2.5"
            >
              {entry.previewObjectUrl ? (
                <img
                  src={entry.previewObjectUrl}
                  alt=""
                  className="h-10 w-12 rounded-[3px] object-cover shrink-0 bg-[#F8F5EE]"
                />
              ) : (
                <div className="h-10 w-12 rounded-[3px] bg-[#F8F5EE] shrink-0" />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#232923]">
                    {entry.file.name}
                  </span>
                  <span className="text-[11px] text-[#62685F] shrink-0">
                    {entry.status === "uploading"
                      ? `${entry.progress}%`
                      : entry.status === "done"
                        ? "Uploaded"
                        : entry.status === "cancelled"
                          ? "Cancelled"
                          : entry.status === "error"
                            ? "Failed"
                            : "Queued"}
                  </span>
                </div>
                {entry.status === "uploading" && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F8F5EE]">
                    <div
                      className="h-full bg-[#263E32] transition-all duration-150"
                      style={{ width: `${entry.progress}%` }}
                    />
                  </div>
                )}
                {entry.error && (
                  <p className="text-[11px] text-[#9E3A2A]">{entry.error}</p>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {entry.status === "uploading" && (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#263E32]" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => cancelEntry(entry)}
                      aria-label={`Cancel upload for ${entry.file.name}`}
                      className="p-1 text-[#62685F] hover:text-[#9E3A2A] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                )}
                {entry.status === "done" && (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-[#263E32]" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => removeEntry(entry)}
                      aria-label="Dismiss"
                      className="p-1 text-[#62685F] hover:text-[#232923] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
                {(entry.status === "error" || entry.status === "cancelled") && (
                  <>
                    <AlertCircle className="h-4 w-4 text-[#9E3A2A]" aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => void runUpload(entry.id, entry.file)}
                      aria-label={`Retry upload for ${entry.file.name}`}
                      className="p-1 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEntry(entry)}
                      aria-label="Remove"
                      className="p-1 text-[#62685F] hover:text-[#232923] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

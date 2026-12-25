"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import type { CmsCollectionConfig } from "@/types/cms";
import type {
  CollectionModuleMeta,
  CollectionOptionSummary,
} from "@/lib/cms/section-items";
import { adminSelectClass } from "@/components/admin/ui/FormPrimitives";

export function CollectionItemsEditor({
  meta,
  availableRecords,
  config,
  onChange,
}: {
  meta: CollectionModuleMeta;
  availableRecords: CollectionOptionSummary[];
  config: CmsCollectionConfig | null;
  onChange: (next: CmsCollectionConfig | undefined) => void;
}) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [selectedAddId, setSelectedAddId] = useState("");
  const [lastRemoved, setLastRemoved] = useState<{
    id: string;
    title: string;
    index: number;
  } | null>(null);

  const byId = new Map(availableRecords.map((r) => [r.id, r]));
  const mode = config?.mode === "curated" ? "curated" : "auto";
  const hiddenSet = new Set(config?.hiddenIds ?? []);

  const orderedIds =
    mode === "curated"
      ? (config?.itemIds ?? []).filter((id) => byId.has(id))
      : availableRecords.map((r) => r.id);

  const activeRecords = orderedIds
    .map((id) => byId.get(id))
    .filter((r): r is CollectionOptionSummary => Boolean(r));

  const unusedRecords = availableRecords.filter((r) => !orderedIds.includes(r.id));
  const visibleCount = activeRecords.filter((r) => !hiddenSet.has(r.id)).length;
  const hiddenCount = activeRecords.length - visibleCount;

  const commitCurated = (nextIds: string[], nextHidden: Set<string> = hiddenSet) => {
    onChange({
      mode: "curated",
      itemIds: nextIds,
      hiddenIds: Array.from(nextHidden).filter((id) => nextIds.includes(id)),
    });
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= orderedIds.length || from === to) return;
    const next = [...orderedIds];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    commitCurated(next);
  };

  const toggleHide = (id: string) => {
    const nextHidden = new Set(hiddenSet);
    if (nextHidden.has(id)) nextHidden.delete(id);
    else nextHidden.add(id);
    commitCurated(orderedIds, nextHidden);
  };

  const removeFromSection = (idx: number) => {
    const id = orderedIds[idx];
    const rec = byId.get(id);
    setLastRemoved({ id, title: rec?.title ?? meta.singular, index: idx });
    const nextIds = orderedIds.filter((_, i) => i !== idx);
    commitCurated(nextIds);
  };

  const undoRemove = () => {
    if (!lastRemoved) return;
    const nextIds = [...orderedIds];
    nextIds.splice(Math.min(lastRemoved.index, nextIds.length), 0, lastRemoved.id);
    setLastRemoved(null);
    commitCurated(nextIds);
  };

  const handleAddExisting = () => {
    if (!selectedAddId || orderedIds.includes(selectedAddId)) return;
    commitCurated([...orderedIds, selectedAddId]);
    setSelectedAddId("");
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62685F]">
        <span>
          <strong className="text-[#232923]">{activeRecords.length}</strong>{" "}
          {meta.label.toLowerCase()} · {visibleCount} visible
          {hiddenCount > 0 ? ` · ${hiddenCount} hidden` : ""}
        </span>
        <Link
          href={meta.manageHref}
          className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline"
        >
          <span>{meta.manageLabel}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </Link>
      </div>

      <p className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/75 px-2.5 py-1.5 text-[10px] leading-snug text-[#62685F]">
        Sourced from <strong className="text-[#232923]">{meta.label}</strong>. Removing or hiding an item here only updates this page section — it never deletes the database record.
      </p>

      {lastRemoved && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-[4px] border border-[#B87D3B]/45 bg-[#B87D3B]/10 px-2.5 py-1.5 text-[11px] text-[#6B4214]"
        >
          <span className="truncate">
            Removed &ldquo;{lastRemoved.title}&rdquo; from section
          </span>
          <button
            type="button"
            onClick={undoRemove}
            className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline shrink-0 cursor-pointer"
          >
            <Undo2 className="h-3 w-3" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {activeRecords.length === 0 ? (
        <div className="rounded-[5px] border border-dashed border-[#D8CBB3] bg-[#F8F5EE]/60 p-3.5 text-center space-y-2">
          <p className="text-xs text-[#62685F]">
            No {meta.label.toLowerCase()} selected for this section.
          </p>
          {availableRecords.length > 0 && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="inline-flex items-center gap-1 rounded-[4px] border border-[#E6D4B7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#232923] hover:bg-[#F8F5EE] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset to All Published ({availableRecords.length})
            </button>
          )}
        </div>
      ) : (
        <ul className="space-y-1.5">
          {activeRecords.map((rec, idx) => {
            const isHidden = hiddenSet.has(rec.id);
            return (
              <li
                key={rec.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveItem(dragIdx, idx);
                  setDragIdx(null);
                }}
                className={`flex items-center gap-1.5 rounded-[5px] border border-[#E6D4B7] bg-white px-2.5 py-2 ${
                  isHidden ? "opacity-65 bg-[#F8F5EE]/60" : ""
                }`}
              >
                <GripVertical
                  className="h-3.5 w-3.5 text-[#62685F] cursor-grab shrink-0"
                  aria-hidden="true"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#232923] truncate">
                    {rec.title}
                  </p>
                  {rec.subtitle && (
                    <p className="text-[10px] text-[#62685F] truncate">
                      {rec.subtitle}
                    </p>
                  )}
                </div>
                {isHidden && (
                  <span className="rounded bg-[#E6D4B7]/50 px-1.5 py-0.5 text-[9px] font-semibold text-[#62685F] shrink-0">
                    Hidden
                  </span>
                )}
                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, idx - 1)}
                    aria-label={`Move ${rec.title} up`}
                    className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeRecords.length - 1}
                    onClick={() => moveItem(idx, idx + 1)}
                    aria-label={`Move ${rec.title} down`}
                    className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleHide(rec.id)}
                    aria-label={isHidden ? `Show ${rec.title}` : `Hide ${rec.title}`}
                    title={isHidden ? "Show in section" : "Hide in section"}
                    className="p-1 hover:bg-[#F8F5EE] rounded cursor-pointer"
                  >
                    {isHidden ? (
                      <EyeOff className="h-3 w-3 text-[#62685F]" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3 w-3 text-[#263E32]" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeFromSection(idx)}
                    aria-label={`Remove ${rec.title} from section`}
                    title="Remove from this section (keeps database record)"
                    className="p-1 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {unusedRecords.length > 0 && (
        <div className="flex items-center gap-1.5 pt-1">
          <select
            aria-label={`Add existing ${meta.singular}`}
            value={selectedAddId}
            onChange={(e) => setSelectedAddId(e.target.value)}
            className={`${adminSelectClass} flex-1`}
          >
            <option value="">Select {meta.singular.toLowerCase()} to add…</option>
            {unusedRecords.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title.slice(0, 52)}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedAddId}
            onClick={handleAddExisting}
            className="inline-flex items-center gap-1 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] disabled:opacity-40 px-2.5 py-2 text-xs font-semibold text-[#F8F5EE] cursor-pointer shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      )}

      {mode === "curated" && availableRecords.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#62685F] hover:text-[#263E32] cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset to Auto (All Published)
          </button>
        </div>
      )}
    </div>
  );
}

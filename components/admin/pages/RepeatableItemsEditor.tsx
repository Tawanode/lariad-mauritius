"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
} from "lucide-react";
import type { CmsRepeatableItem, CmsSectionType } from "@/types/cms";
import type { AdminCmsMediaOption } from "@/lib/admin/cms-types";
import { APPROVED_ICON_OPTIONS } from "@/lib/cms/registry";
import {
  adminInputClass,
  adminSecondaryBtnClass,
  adminSelectClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";

function makeItemId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function createEmptyItem(sectionType: CmsSectionType): CmsRepeatableItem {
  switch (sectionType) {
    case "amenities_strip":
      return {
        id: makeItemId("hl"),
        icon: "Sparkles",
        label: "New Highlight",
        labelFr: "",
        isVisible: true,
      };
    case "policies_grid":
      return {
        id: makeItemId("policy"),
        icon: "FileText",
        title: "New Policy",
        titleFr: "",
        description: "",
        descriptionFr: "",
        isVisible: true,
      };
    case "contact_info":
      return {
        id: makeItemId("contact"),
        icon: "MessageCircle",
        title: "New Contact Channel",
        titleFr: "",
        description: "",
        descriptionFr: "",
        linkLabel: "",
        linkLabelFr: "",
        linkHref: "",
        isVisible: true,
      };
    default:
      return {
        id: makeItemId("item"),
        icon: "Sparkles",
        title: "New Card",
        titleFr: "",
        description: "",
        descriptionFr: "",
        isVisible: true,
      };
  }
}

export function RepeatableItemsEditor({
  sectionType,
  variant,
  items,
  isFallbackInitialized,
  defaultItems,
  mediaOptions,
  manageModuleHref,
  manageModuleLabel,
  onChange,
}: {
  sectionType: CmsSectionType;
  variant?: string | null;
  items: CmsRepeatableItem[];
  isFallbackInitialized: boolean;
  defaultItems?: CmsRepeatableItem[];
  mediaOptions: AdminCmsMediaOption[];
  manageModuleHref?: string;
  manageModuleLabel?: string;
  onChange: (nextItems: CmsRepeatableItem[]) => void;
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{
    item: CmsRepeatableItem;
    index: number;
  } | null>(null);
  const focusIdRef = useRef<string | null>(null);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    const id = focusIdRef.current;
    if (!id) return;
    focusIdRef.current = null;
    window.requestAnimationFrame(() => {
      inputRefs.current[id]?.focus();
      inputRefs.current[id]?.select();
    });
  }, [items, expandedId]);

  const visibleCount = items.filter((i) => i.isVisible !== false).length;
  const hiddenCount = items.length - visibleCount;

  const updateItem = (idx: number, patch: Partial<CmsRepeatableItem>) => {
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const handleAdd = () => {
    const created = createEmptyItem(sectionType);
    focusIdRef.current = created.id;
    setExpandedId(created.id);
    setLastDeleted(null);
    onChange([...items, created]);
  };

  const handleDuplicate = (idx: number) => {
    const src = items[idx];
    const copy: CmsRepeatableItem = {
      ...src,
      id: makeItemId(sectionType === "policies_grid" ? "policy" : "item"),
    };
    focusIdRef.current = copy.id;
    setExpandedId(copy.id);
    onChange([...items.slice(0, idx + 1), copy, ...items.slice(idx + 1)]);
  };

  const handleDelete = (idx: number) => {
    const removed = items[idx];
    setLastDeleted({ item: removed, index: idx });
    if (expandedId === removed.id) setExpandedId(null);
    onChange(items.filter((_, i) => i !== idx));
  };

  const handleUndoDelete = () => {
    if (!lastDeleted) return;
    const next = [...items];
    next.splice(Math.min(lastDeleted.index, next.length), 0, lastDeleted.item);
    setExpandedId(lastDeleted.item.id);
    setLastDeleted(null);
    onChange(next);
  };

  const isStrip = sectionType === "amenities_strip";
  const isPolicy = sectionType === "policies_grid";
  const isContact = sectionType === "contact_info";
  const usesPhoto =
    (sectionType === "highlights_grid" || sectionType === "featured_content") &&
    (variant === "photo_cards" || variant === "editorial_rows");

  const itemNoun = isPolicy
    ? "Policy"
    : isContact
      ? "Contact Card"
      : isStrip
        ? "Highlight"
        : "Card";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62685F]">
        <span>
          <strong className="text-[#232923]">{items.length}</strong>{" "}
          {items.length === 1 ? "item" : "items"} · {visibleCount} visible
          {hiddenCount > 0 ? ` · ${hiddenCount} hidden` : ""}
        </span>
        {manageModuleHref && manageModuleLabel && (
          <Link
            href={manageModuleHref}
            className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline"
          >
            <span>{manageModuleLabel}</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>
        )}
      </div>

      {isFallbackInitialized && items.length > 0 && (
        <p className="rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/75 px-2.5 py-1.5 text-[10px] leading-snug text-[#62685F]">
          Loaded from existing verified records. Any edit, reorder, or visibility change saves directly to this page draft.
        </p>
      )}

      {lastDeleted && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-[4px] border border-[#B87D3B]/45 bg-[#B87D3B]/10 px-2.5 py-1.5 text-[11px] text-[#6B4214]"
        >
          <span className="truncate">
            Removed &ldquo;{lastDeleted.item.title || lastDeleted.item.label || itemNoun}&rdquo;
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 font-semibold text-[#263E32] hover:underline shrink-0 cursor-pointer"
          >
            <Undo2 className="h-3 w-3" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-[5px] border border-dashed border-[#D8CBB3] bg-[#F8F5EE]/60 p-4 text-center space-y-2">
          <p className="text-xs text-[#62685F]">
            No items in this section. Intentionally empty sections stay empty on the preview and live page.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex items-center gap-1 rounded-[4px] bg-[#263E32] px-2.5 py-1.5 text-[11px] font-semibold text-[#F8F5EE] cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              Add {itemNoun}
            </button>
            {defaultItems && defaultItems.length > 0 && (
              <button
                type="button"
                onClick={() => onChange(defaultItems)}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#E6D4B7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#232923] hover:bg-[#F8F5EE] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                Load Defaults ({defaultItems.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((item, idx) => {
            const isOpen = expandedId === item.id;
            const isHidden = item.isVisible === false;
            const displayTitle =
              (isStrip ? item.label : item.title)?.trim() || `${itemNoun} ${idx + 1}`;

            return (
              <li
                key={item.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIdx !== null) moveItem(dragIdx, idx);
                  setDragIdx(null);
                }}
                className={`rounded-[5px] border transition-colors ${
                  isOpen
                    ? "border-[#263E32] bg-white shadow-2xs"
                    : "border-[#E6D4B7] bg-[#F8F5EE]/45 hover:bg-white"
                } ${isHidden ? "opacity-75" : ""}`}
              >
                {/* Collapsible Card Header */}
                <div className="flex items-center gap-1.5 px-2.5 py-2">
                  <GripVertical
                    className="h-3.5 w-3.5 text-[#62685F] cursor-grab shrink-0"
                    aria-hidden="true"
                  />
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : item.id)}
                    className="flex-1 min-w-0 flex items-center gap-1.5 text-left cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-[#263E32] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-[#62685F] shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-xs font-semibold text-[#232923] truncate">
                      {displayTitle}
                    </span>
                  </button>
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
                      aria-label={`Move ${displayTitle} up`}
                      className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label={`Move ${displayTitle} down`}
                      className="p-1 text-[#62685F] hover:text-[#232923] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateItem(idx, { isVisible: isHidden })}
                      aria-label={isHidden ? `Show ${displayTitle}` : `Hide ${displayTitle}`}
                      title={isHidden ? "Show item" : "Hide item"}
                      className="p-1 text-[#263E32] hover:bg-[#F8F5EE] rounded cursor-pointer"
                    >
                      {isHidden ? (
                        <EyeOff className="h-3 w-3 text-[#62685F]" aria-hidden="true" />
                      ) : (
                        <Eye className="h-3 w-3 text-[#263E32]" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(idx)}
                      aria-label={`Duplicate ${displayTitle}`}
                      title="Duplicate"
                      className="p-1 text-[#62685F] hover:text-[#232923] cursor-pointer"
                    >
                      <Copy className="h-3 w-3" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(idx)}
                      aria-label={`Delete ${displayTitle}`}
                      title="Delete"
                      className="p-1 text-[#9E3A2A] hover:bg-[#9E3A2A]/10 rounded cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Expanded Section-Specific Fields */}
                {isOpen && (
                  <div className="border-t border-[#E6D4B7]/70 p-2.5 space-y-2.5 bg-white rounded-b-[5px]">
                    {(isStrip || isPolicy || isContact || !usesPhoto) && (
                      <div>
                        <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                          Icon
                        </label>
                        <select
                          aria-label={`Icon for ${displayTitle}`}
                          value={item.icon ?? (isPolicy ? "FileText" : "Sparkles")}
                          onChange={(e) => updateItem(idx, { icon: e.target.value })}
                          className={adminSelectClass}
                        >
                          {APPROVED_ICON_OPTIONS.map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {isStrip ? (
                      <>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Label (EN)
                          </label>
                          <input
                            ref={(el) => {
                              inputRefs.current[item.id] = el;
                            }}
                            value={item.label ?? ""}
                            onChange={(e) => updateItem(idx, { label: e.target.value })}
                            placeholder="Short highlight label"
                            className={adminInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Label (FR — optional override)
                          </label>
                          <input
                            value={item.labelFr ?? ""}
                            onChange={(e) => updateItem(idx, { labelFr: e.target.value })}
                            placeholder="French label (auto-translated if blank)"
                            className={adminInputClass}
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Title (EN)
                          </label>
                          <input
                            ref={(el) => {
                              inputRefs.current[item.id] = el;
                            }}
                            value={item.title ?? ""}
                            onChange={(e) => updateItem(idx, { title: e.target.value })}
                            placeholder={`${itemNoun} title`}
                            className={adminInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Title (FR — optional override)
                          </label>
                          <input
                            value={item.titleFr ?? ""}
                            onChange={(e) => updateItem(idx, { titleFr: e.target.value })}
                            placeholder="Titre en français"
                            className={adminInputClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Description (EN)
                          </label>
                          <textarea
                            rows={3}
                            value={item.description ?? ""}
                            onChange={(e) => updateItem(idx, { description: e.target.value })}
                            placeholder="Clear, accurate description"
                            className={adminTextareaClass}
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                            Description (FR — optional override)
                          </label>
                          <textarea
                            rows={3}
                            value={item.descriptionFr ?? ""}
                            onChange={(e) => updateItem(idx, { descriptionFr: e.target.value })}
                            placeholder="Description en français"
                            className={adminTextareaClass}
                          />
                        </div>

                        {usesPhoto && (
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                              Image
                            </label>
                            <select
                              value={item.mediaAssetId ?? ""}
                              onChange={(e) =>
                                updateItem(idx, { mediaAssetId: e.target.value || undefined })
                              }
                              className={adminSelectClass}
                            >
                              <option value="">No image</option>
                              {mediaOptions.map((m) => (
                                <option key={m.id} value={m.id}>
                                  {(m.caption || m.alt || m.url).slice(0, 44)}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {!isPolicy && (
                          <div className="grid grid-cols-1 gap-2 pt-1 border-t border-[#F8F5EE]">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                                  Link Label (EN)
                                </label>
                                <input
                                  placeholder="Optional link label"
                                  value={item.linkLabel ?? ""}
                                  onChange={(e) => updateItem(idx, { linkLabel: e.target.value })}
                                  className={adminInputClass}
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                                  Link Label (FR)
                                </label>
                                <input
                                  placeholder="Libellé FR"
                                  value={item.linkLabelFr ?? ""}
                                  onChange={(e) => updateItem(idx, { linkLabelFr: e.target.value })}
                                  className={adminInputClass}
                                />
                              </div>
                            </div>
                            <div>
                              <label className="block text-[10px] font-semibold uppercase tracking-wider text-[#62685F] mb-1">
                                Link URL
                              </label>
                              <input
                                placeholder="/rooms, tel:..., or https://..."
                                value={item.linkHref ?? ""}
                                onChange={(e) => updateItem(idx, { linkHref: e.target.value })}
                                className={adminInputClass}
                              />
                            </div>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {items.length > 0 && (
        <button
          type="button"
          onClick={handleAdd}
          className={adminSecondaryBtnClass}
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add {itemNoun}</span>
        </button>
      )}
    </div>
  );
}

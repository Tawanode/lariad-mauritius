"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Send,
  Smartphone,
  Tablet,
  Trash2,
  Undo2,
} from "lucide-react";
import type { CmsSectionPayload, CmsSectionType } from "@/types/cms";
import type {
  AdminCmsMediaOption,
  AdminCmsPageDetail,
} from "@/lib/admin/cms-types";
import type { CmsRenderData } from "@/lib/cms/render-types";
import {
  CMS_SECTION_TYPES,
  SECTION_REGISTRY_META,
  createDefaultSectionContent,
} from "@/lib/cms/registry";
import {
  discardCmsDraftAction,
  publishCmsPageAction,
  saveCmsDraftAction,
  setCmsPageStatusAction,
} from "@/app/(admin)/admin/pages/actions";
import { CmsPageRenderer } from "@/components/cms/CmsPageRenderer";
import {
  buildDraftPreviewData,
  computePreviewScrollTop,
  selectNextSectionAfterDelete,
  type CmsPreviewMode,
} from "@/lib/cms/preview-state";
import type { PublicLocale } from "@/lib/i18n/config";

const SectionSettingsForm = dynamic(
  () => import("./SectionSettingsForm").then((m) => m.SectionSettingsForm),
  {
    loading: () => (
      <div className="space-y-3 animate-pulse p-2">
        <div className="h-8 rounded-[4px] bg-[#E6D4B7]/40" />
        <div className="h-24 rounded-[4px] bg-[#E6D4B7]/30" />
      </div>
    ),
  }
);
import {
  FormField,
  adminInputClass,
  adminPrimaryBtnClass,
  adminSecondaryBtnClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";

function newUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function PageEditorClient({
  initialDetail,
  mediaOptions,
  basePreviewData,
  canPublish,
}: {
  initialDetail: AdminCmsPageDetail;
  mediaOptions: AdminCmsMediaOption[];
  basePreviewData: CmsRenderData;
  canPublish: boolean;
}) {
  const { pushToast } = useToast();
  const router = useRouter();
  const previewScrollRef = useRef<HTMLDivElement | null>(null);
  const skipNextAutoScrollRef = useRef(false);

  const [title, setTitle] = useState(initialDetail.title);
  const [sections, setSections] = useState<CmsSectionPayload[]>(initialDetail.sections);
  const [seo, setSeo] = useState(initialDetail.seo);
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    title: initialDetail.title,
    sections: initialDetail.sections,
    seo: initialDetail.seo,
  }));
  const [draftVersion, setDraftVersion] = useState(initialDetail.draftVersion);
  const [status, setStatus] = useState(initialDetail.status);
  const [hasUnpublished, setHasUnpublished] = useState(initialDetail.hasUnpublishedChanges);

  const [selectedId, setSelectedId] = useState<string | null>(
    initialDetail.sections.find((s) => !s.isDeletedDraft)?.id ?? null
  );
  const [settingsTab, setSettingsTab] = useState<"section" | "seo">("section");
  const [mobilePanel, setMobilePanel] = useState<"sections" | "preview" | "settings">("sections");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [previewMode, setPreviewMode] = useState<CmsPreviewMode>("full");
  const [previewLocale, setPreviewLocale] = useState<PublicLocale>("en");
  const [scrollNonce, setScrollNonce] = useState(0);
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [changeSummary, setChangeSummary] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const serverKey = `${initialDetail.id}:${initialDetail.draftVersion}:${initialDetail.updatedAt}:${initialDetail.hasUnpublishedChanges}`;
  const [lastServerKey, setLastServerKey] = useState(serverKey);
  if (serverKey !== lastServerKey) {
    setLastServerKey(serverKey);
    setTitle(initialDetail.title);
    setSections(initialDetail.sections);
    setSeo(initialDetail.seo);
    setSavedSnapshot({
      title: initialDetail.title,
      sections: initialDetail.sections,
      seo: initialDetail.seo,
    });
    setDraftVersion(initialDetail.draftVersion);
    setStatus(initialDetail.status);
    setHasUnpublished(initialDetail.hasUnpublishedChanges);
    setSelectedId((prev) =>
      initialDetail.sections.some((s) => s.id === prev && !s.isDeletedDraft)
        ? prev
        : (initialDetail.sections.find((s) => !s.isDeletedDraft)?.id ?? null)
    );
    setDirty(false);
  }

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const activeSections = useMemo(
    () => sections.filter((s) => !s.isDeletedDraft),
    [sections]
  );
  const deletedSections = useMemo(
    () => sections.filter((s) => s.isDeletedDraft),
    [sections]
  );
  const selectedSection = useMemo(
    () => sections.find((s) => s.id === selectedId) ?? null,
    [sections, selectedId]
  );

  const mediaMap = useMemo(() => {
    const m = { ...basePreviewData.mediaMap };
    for (const opt of mediaOptions) {
      m[opt.id] = { id: opt.id, url: opt.url, alt: opt.alt, caption: opt.caption };
    }
    return m;
  }, [basePreviewData.mediaMap, mediaOptions]);

  const previewData: CmsRenderData = useMemo(
    () =>
      buildDraftPreviewData(basePreviewData, {
        title,
        sections: activeSections,
        mediaMap,
        locale: previewLocale,
      }),
    [basePreviewData, title, activeSections, mediaMap, previewLocale]
  );

  // Lightweight deferral keeps typing responsive without reloading an iframe
  const deferredPreviewData = useDeferredValue(previewData);

  // Scroll ONLY the preview container when selectedId or previewMode changes
  // (never when section text changes while typing).
  useEffect(() => {
    if (previewMode !== "full" || !selectedId) return;
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      return;
    }

    const container = previewScrollRef.current;
    if (!container) return;

    const frame = window.requestAnimationFrame(() => {
      const target = container.querySelector<HTMLElement>(
        `[data-preview-section-id="${CSS.escape(selectedId)}"]`
      );
      if (!target) return;
      const containerRect = container.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const nextTop = computePreviewScrollTop({
        containerTop: containerRect.top,
        containerScrollTop: container.scrollTop,
        targetTop: targetRect.top,
        padding: 12,
      });
      container.scrollTo({ top: nextTop, behavior: "smooth" });
    });

    return () => window.cancelAnimationFrame(frame);
  }, [selectedId, previewMode, scrollNonce]);

  const handleSelectSectionFromPreview = useCallback((sectionId: string) => {
    skipNextAutoScrollRef.current = true;
    setSelectedId(sectionId);
    setSettingsTab("section");
  }, []);

  const mutateSections = (updater: (prev: CmsSectionPayload[]) => CmsSectionPayload[]) => {
    setSections(updater);
    setDirty(true);
    setHasUnpublished(true);
  };

  const addSection = (sectionType: CmsSectionType) => {
    const defaults = createDefaultSectionContent(sectionType);
    const created: CmsSectionPayload = {
      id: newUuid(),
      sectionType,
      variant: defaults.variant,
      sortOrder: sections.length,
      isVisible: true,
      isDeletedDraft: false,
      content: defaults.content,
    };
    mutateSections((prev) => [...prev, created]);
    setSelectedId(created.id);
    setSettingsTab("section");
    setShowAddPicker(false);
  };

  const moveSection = (activeIdx: number, dir: -1 | 1) => {
    const targetIdx = activeIdx + dir;
    if (targetIdx < 0 || targetIdx >= activeSections.length) return;
    const reordered = [...activeSections];
    [reordered[activeIdx], reordered[targetIdx]] = [reordered[targetIdx], reordered[activeIdx]];
    mutateSections(() => [
      ...reordered.map((s, i) => ({ ...s, sortOrder: i })),
      ...deletedSections,
    ]);
  };

  const reorderDrag = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    const reordered = [...activeSections];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    mutateSections(() => [
      ...reordered.map((s, i) => ({ ...s, sortOrder: i })),
      ...deletedSections,
    ]);
  };

  const handleSaveDraft = async (): Promise<number | null> => {
    setBusy("save");
    const res = await saveCmsDraftAction({
      pageId: initialDetail.id,
      title,
      expectedDraftVersion: draftVersion,
      sections: [...activeSections, ...deletedSections].map((s, idx) => ({
        ...s,
        sortOrder: idx,
      })),
      seo,
    });
    setBusy(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return null;
    }
    setDraftVersion(res.data.draftVersion);
    setSavedSnapshot({
      title,
      sections: [...activeSections, ...deletedSections].map((s, idx) => ({
        ...s,
        sortOrder: idx,
      })),
      seo,
    });
    setDirty(false);
    setHasUnpublished(true);
    pushToast({ tone: "success", title: "Draft saved" });
    return res.data.draftVersion;
  };

  const handlePublish = async () => {
    let versionToPublish = draftVersion;
    if (dirty) {
      const savedVersion = await handleSaveDraft();
      if (savedVersion === null) return;
      versionToPublish = savedVersion;
    }
    setBusy("publish");
    const res = await publishCmsPageAction({
      pageId: initialDetail.id,
      expectedDraftVersion: versionToPublish,
      changeSummary: changeSummary || undefined,
    });
    setBusy(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Publish failed", description: res.error });
      return;
    }
    setDraftVersion(res.data.draftVersion);
    setStatus("published");
    setHasUnpublished(false);
    setDirty(false);
    setSections((prev) => prev.filter((s) => !s.isDeletedDraft));
    setChangeSummary("");
    pushToast({
      tone: "success",
      title: `Published Version ${res.data.versionNumber}`,
      description: "Live website updated immediately.",
    });
  };

  const handleDiscard = async () => {
    // When unsaved edits exist, restore the last saved draft without losing
    // previously saved unpublished changes.
    if (dirty) {
      if (
        !window.confirm(
          "Discard unsaved edits and restore the last saved draft?"
        )
      ) {
        return;
      }
      setTitle(savedSnapshot.title);
      setSections(savedSnapshot.sections);
      setSeo(savedSnapshot.seo);
      setSelectedId((prev) =>
        savedSnapshot.sections.some((s) => s.id === prev && !s.isDeletedDraft)
          ? prev
          : (savedSnapshot.sections.find((s) => !s.isDeletedDraft)?.id ?? null)
      );
      setDirty(false);
      setHasUnpublished(initialDetail.hasUnpublishedChanges || draftVersion !== (initialDetail.publishedVersion ?? 0));
      pushToast({
        tone: "success",
        title: "Unsaved edits discarded",
        description: "Restored the last saved draft.",
      });
      return;
    }

    if (
      !window.confirm(
        "Discard all saved unpublished draft changes and revert to the live snapshot?"
      )
    ) {
      return;
    }
    setBusy("discard");
    const res = await discardCmsDraftAction(initialDetail.id);
    setBusy(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Discard failed", description: res.error });
      return;
    }
    if (initialDetail.publishedSnapshot.length > 0) {
      setSections(initialDetail.publishedSnapshot);
      setSavedSnapshot({
        title: initialDetail.title,
        sections: initialDetail.publishedSnapshot,
        seo: initialDetail.seo,
      });
      setSelectedId((prev) =>
        initialDetail.publishedSnapshot.some((s) => s.id === prev)
          ? prev
          : (initialDetail.publishedSnapshot[0]?.id ?? null)
      );
    }
    setDraftVersion(res.data.draftVersion);
    setDirty(false);
    setHasUnpublished(false);
    pushToast({ tone: "success", title: "Draft discarded" });
    router.refresh();
  };

  const isTemplate =
    initialDetail.pageType === "property_detail_template" ||
    initialDetail.pageType === "property_rooms_template" ||
    initialDetail.pageType === "room_detail_template";
  const publicPath = isTemplate
    ? null
    : initialDetail.slug === "home"
      ? "/"
      : `/${initialDetail.slug}`;

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-col gap-3 rounded-[6px] border border-[#E6D4B7] bg-white p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <Link
              href="/admin/pages"
              className="text-xs font-medium text-[#62685F] hover:text-[#263E32]"
            >
              ← Pages
            </Link>
            <input
              aria-label="Page title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setDirty(true);
              }}
              className="font-semibold text-base text-[#232923] border-b border-transparent hover:border-[#D8CBB3] focus:border-[#263E32] focus:outline-none px-1 py-0.5 min-w-[180px]"
            />
            <StatusBadge status={status} />
            {(hasUnpublished || dirty) && (
              <span className="rounded bg-[#B87D3B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#6B4214]">
                {dirty ? "Unsaved edits" : "Unpublished draft"}
              </span>
            )}
            <span className="text-[11px] text-[#62685F]">draft v{draftVersion}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/admin/pages/${initialDetail.id}/revisions`}
              className={adminSecondaryBtnClass}
            >
              <History className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revisions</span>
            </Link>
            <Link
              href={`/admin/pages/${initialDetail.id}/preview`}
              target="_blank"
              rel="noopener noreferrer"
              title={
                dirty
                  ? "Opens the last saved draft in a new tab (unsaved edits are not included until saved)"
                  : "Opens the current saved draft in a new tab"
              }
              className={adminSecondaryBtnClass}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dirty ? "Preview Tab (Saved)" : "Preview Tab"}</span>
            </Link>
            {publicPath && status === "published" && (
              <a
                href={buildPublicSiteUrl(publicPath)}
                target="_blank"
                rel="noopener noreferrer"
                className={adminSecondaryBtnClass}
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live</span>
              </a>
            )}
            {(dirty || (initialDetail.publishedVersion && hasUnpublished)) && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handleDiscard}
                className={adminSecondaryBtnClass}
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dirty ? "Discard Unsaved" : "Discard Draft"}</span>
              </button>
            )}
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleSaveDraft}
              className={adminSecondaryBtnClass}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy === "save" ? "Saving…" : "Save Draft"}</span>
            </button>
            {canPublish && (
              <button
                type="button"
                disabled={busy !== null}
                onClick={handlePublish}
                className={adminPrimaryBtnClass}
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{busy === "publish" ? "Publishing…" : "Publish"}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <input
            aria-label="Optional publish change summary"
            placeholder="Optional change summary for revision history…"
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            className="flex-1 min-w-[200px] h-8 rounded-[4px] border border-[#E6D4B7] px-2.5 text-xs focus:border-[#263E32] focus:outline-none"
          />
          {!initialDetail.isSystemPage && canPublish && status !== "archived" && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm("Unpublish / archive this custom page?")) return;
                const res = await setCmsPageStatusAction(initialDetail.id, "archived");
                if (!res.ok) pushToast({ tone: "error", title: "Failed", description: res.error });
                else {
                  setStatus("archived");
                  pushToast({ tone: "success", title: "Page archived" });
                }
              }}
              className="text-xs text-[#9E3A2A] hover:underline cursor-pointer"
            >
              Archive Page
            </button>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Panel Tabs */}
      <div className="flex xl:hidden rounded-[6px] border border-[#E6D4B7] bg-white p-1 gap-1">
        {(["sections", "preview", "settings"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePanel(tab)}
            className={`flex-1 rounded-[4px] py-2 text-xs font-semibold capitalize cursor-pointer ${
              mobilePanel === tab
                ? "bg-[#263E32] text-[#F8F5EE]"
                : "text-[#62685F] hover:bg-[#F8F5EE]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* 3-Panel Editor Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Panel 1: Section Navigation */}
        <aside
          aria-label="Page sections"
          className={`xl:col-span-3 rounded-[6px] border border-[#E6D4B7] bg-white p-3.5 space-y-3 ${
            mobilePanel === "sections" ? "block" : "hidden xl:block"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#232923]">
              Sections ({activeSections.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddPicker((v) => !v)}
              className="inline-flex items-center gap-1 rounded-[4px] bg-[#263E32] px-2.5 py-1.5 text-[11px] font-semibold text-[#F8F5EE] cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>

          {showAddPicker && (
            <div className="max-h-64 overflow-y-auto rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/70 p-2 space-y-1">
              {CMS_SECTION_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => addSection(type)}
                  className="w-full text-left rounded-[4px] px-2.5 py-2 text-xs hover:bg-white transition-colors cursor-pointer"
                >
                  <p className="font-semibold text-[#232923]">
                    {SECTION_REGISTRY_META[type].label}
                  </p>
                  <p className="text-[10px] text-[#62685F] line-clamp-1">
                    {SECTION_REGISTRY_META[type].description}
                  </p>
                </button>
              ))}
            </div>
          )}

          <ul className="space-y-2">
            {activeSections.map((sec, idx) => {
              const isSelected = sec.id === selectedId;
              const meta = SECTION_REGISTRY_META[sec.sectionType];
              return (
                <li
                  key={sec.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null) reorderDrag(dragIndex, idx);
                    setDragIndex(null);
                  }}
                  className={`rounded-[5px] border p-2.5 transition-colors ${
                    isSelected
                      ? "border-[#263E32] bg-[#263E32]/[0.05]"
                      : "border-[#E6D4B7] bg-white hover:bg-[#F8F5EE]/60"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <GripVertical
                      className="h-3.5 w-3.5 mt-0.5 text-[#62685F] cursor-grab shrink-0"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(sec.id);
                        setScrollNonce((n) => n + 1);
                        setSettingsTab("section");
                        setMobilePanel("settings");
                      }}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-semibold text-[#232923] truncate">
                        {meta?.label ?? sec.sectionType}
                      </p>
                      <p className="text-[11px] text-[#62685F] truncate">
                        {String(sec.content?.heading || sec.content?.eyebrow || "Untitled section")}
                      </p>
                    </button>
                    {!sec.isVisible && (
                      <span className="rounded bg-[#F8F5EE] px-1.5 py-0.5 text-[10px] text-[#62685F]">
                        Hidden
                      </span>
                    )}
                  </div>

                  <div className="mt-2 pt-2 border-t border-[#F8F5EE] flex items-center justify-end gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      aria-label={`Move ${meta?.label ?? sec.sectionType} up`}
                      className="p-1 rounded hover:bg-[#F8F5EE] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3 text-[#232923]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeSections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      aria-label={`Move ${meta?.label ?? sec.sectionType} down`}
                      className="p-1 rounded hover:bg-[#F8F5EE] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3 text-[#232923]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSections((prev) =>
                          prev.map((p) => (p.id === sec.id ? { ...p, isVisible: !p.isVisible } : p))
                        )
                      }
                      aria-label={sec.isVisible ? "Hide section" : "Show section"}
                      title={sec.isVisible ? "Hide section" : "Show section"}
                      className="p-1 rounded hover:bg-[#F8F5EE] cursor-pointer"
                    >
                      {sec.isVisible ? (
                        <Eye className="h-3 w-3 text-[#263E32]" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3 w-3 text-[#62685F]" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const copy: CmsSectionPayload = {
                          ...sec,
                          id: newUuid(),
                          content: JSON.parse(JSON.stringify(sec.content)),
                        };
                        mutateSections((prev) => {
                          const i = prev.findIndex((p) => p.id === sec.id);
                          return [...prev.slice(0, i + 1), copy, ...prev.slice(i + 1)];
                        });
                        setSelectedId(copy.id);
                      }}
                      aria-label="Duplicate section"
                      title="Duplicate section"
                      className="p-1 rounded hover:bg-[#F8F5EE] cursor-pointer"
                    >
                      <Copy className="h-3 w-3 text-[#232923]" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextId = selectNextSectionAfterDelete(
                          activeSections,
                          sec.id,
                          selectedId
                        );
                        mutateSections((prev) =>
                          prev.map((p) => (p.id === sec.id ? { ...p, isDeletedDraft: true } : p))
                        );
                        if (selectedId === sec.id) setSelectedId(nextId);
                      }}
                      aria-label="Remove section from draft"
                      title="Remove section (can restore before publishing)"
                      className="p-1 rounded hover:bg-[#9E3A2A]/10 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3 text-[#9E3A2A]" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {deletedSections.length > 0 && (
            <div className="pt-3 border-t border-[#E6D4B7] space-y-1.5">
              <p className="text-[10px] uppercase tracking-wider font-semibold text-[#62685F]">
                Removed in Draft ({deletedSections.length})
              </p>
              {deletedSections.map((sec) => (
                <div
                  key={sec.id}
                  className="flex items-center justify-between gap-2 rounded-[4px] bg-[#F8F5EE] px-2.5 py-1.5 text-[11px]"
                >
                  <span className="truncate text-[#62685F] line-through">
                    {SECTION_REGISTRY_META[sec.sectionType]?.label ?? sec.sectionType}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      mutateSections((prev) =>
                        prev.map((p) => (p.id === sec.id ? { ...p, isDeletedDraft: false } : p))
                      )
                    }
                    className="inline-flex items-center gap-1 font-semibold text-[#263E32] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Panel 2: Live Preview */}
        <section
          aria-label="Live draft preview"
          className={`xl:col-span-5 rounded-[6px] border border-[#E6D4B7] bg-white overflow-hidden ${
            mobilePanel === "preview" ? "block" : "hidden xl:block"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D4B7] bg-[#F8F5EE]/70 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#232923]">
                Live Draft Preview
              </span>
              {/* Preview Mode Selector: Full Page vs Selected Section */}
              <div
                role="group"
                aria-label="Preview mode"
                className="inline-flex rounded-[4px] border border-[#E6D4B7] bg-white p-0.5 text-[11px]"
              >
                <button
                  type="button"
                  onClick={() => setPreviewMode("full")}
                  aria-pressed={previewMode === "full"}
                  className={`rounded-[3px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                    previewMode === "full"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "text-[#62685F] hover:text-[#232923]"
                  }`}
                >
                  Full Page
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("selected")}
                  aria-pressed={previewMode === "selected"}
                  className={`rounded-[3px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                    previewMode === "selected"
                      ? "bg-[#263E32] text-[#F8F5EE]"
                      : "text-[#62685F] hover:text-[#232923]"
                  }`}
                >
                  Selected Section
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Website Content Preview Language (distinct from Admin UI language) */}
              <div
                role="group"
                aria-label="Preview content language"
                translate="no"
                className="notranslate inline-flex rounded-[4px] border border-[#E6D4B7] bg-white p-0.5 text-[10px] font-semibold"
              >
                {(["en", "fr"] as const).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    translate="no"
                    aria-pressed={previewLocale === loc}
                    onClick={() => setPreviewLocale(loc)}
                    className={`notranslate rounded-[3px] px-1.5 py-0.5 uppercase cursor-pointer ${
                      previewLocale === loc
                        ? "bg-[#263E32] text-[#F8F5EE]"
                        : "text-[#62685F] hover:text-[#232923]"
                    }`}
                  >
                    {loc}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {(
                  [
                    { id: "desktop", Icon: Monitor, label: "Desktop preview" },
                    { id: "tablet", Icon: Tablet, label: "Tablet preview" },
                    { id: "mobile", Icon: Smartphone, label: "Mobile preview" },
                  ] as const
                ).map(({ id, Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    aria-pressed={viewport === id}
                    onClick={() => setViewport(id)}
                    className={`p-1.5 rounded cursor-pointer ${
                      viewport === id
                        ? "bg-[#263E32] text-[#F8F5EE]"
                        : "text-[#62685F] hover:bg-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {previewMode === "full" && selectedSection && !selectedSection.isVisible && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B87D3B]/35 bg-[#B87D3B]/10 px-3.5 py-1.5 text-[11px] text-[#6B4214]">
              <span>Selected section is hidden in Full Page mode.</span>
              <button
                type="button"
                onClick={() => setPreviewMode("selected")}
                className="font-semibold underline underline-offset-2 hover:text-[#263E32] cursor-pointer"
              >
                Switch to Selected Section
              </button>
            </div>
          )}

          <div
            ref={previewScrollRef}
            className="max-h-[78vh] overflow-y-auto overflow-x-auto bg-[#E6D4B7]/25 p-2 flex justify-center"
          >
            <div
              className={`w-full bg-[#F8F5EE] shadow-sm transition-all overflow-hidden border border-[#E6D4B7]/60 ${
                viewport === "mobile"
                  ? "max-w-[390px]"
                  : viewport === "tablet"
                    ? "max-w-[768px]"
                    : "max-w-full"
              }`}
            >
              <CmsPageRenderer
                data={deferredPreviewData}
                isPreview
                previewMode={previewMode}
                selectedSectionId={selectedId}
                onSelectSection={handleSelectSectionFromPreview}
              />
            </div>
          </div>
        </section>

        {/* Panel 3: Settings & Page SEO */}
        <aside
          aria-label="Section settings and SEO"
          className={`xl:col-span-4 rounded-[6px] border border-[#E6D4B7] bg-white p-3.5 space-y-3 ${
            mobilePanel === "settings" ? "block" : "hidden xl:block"
          }`}
        >
          <div className="flex rounded-[4px] border border-[#E6D4B7] p-0.5 bg-[#F8F5EE]">
            <button
              type="button"
              onClick={() => setSettingsTab("section")}
              className={`flex-1 rounded-[3px] py-1.5 text-xs font-semibold cursor-pointer ${
                settingsTab === "section"
                  ? "bg-white text-[#232923] shadow-xs"
                  : "text-[#62685F]"
              }`}
            >
              Section Settings
            </button>
            <button
              type="button"
              onClick={() => setSettingsTab("seo")}
              className={`flex-1 rounded-[3px] py-1.5 text-xs font-semibold cursor-pointer ${
                settingsTab === "seo"
                  ? "bg-white text-[#232923] shadow-xs"
                  : "text-[#62685F]"
              }`}
            >
              Page SEO
            </button>
          </div>

          {settingsTab === "section" ? (
            selectedSection ? (
              <div className="max-h-[72vh] overflow-y-auto pr-0.5">
                <SectionSettingsForm
                  section={selectedSection}
                  mediaOptions={mediaOptions}
                  onChange={(next) =>
                    mutateSections((prev) =>
                      prev.map((p) => (p.id === next.id ? next : p))
                    )
                  }
                />
              </div>
            ) : (
              <p className="py-10 text-center text-xs text-[#62685F]">
                Select a section from the left panel to edit its content, image, buttons, or approved layout tokens.
              </p>
            )
          ) : (
            <div className="space-y-3">
              <FormField label="SEO Title" htmlFor="page-seo-title">
                <input
                  id="page-seo-title"
                  value={seo.draftTitle}
                  onChange={(e) => {
                    setSeo({ ...seo, draftTitle: e.target.value });
                    setDirty(true);
                  }}
                  placeholder="Page title for search results"
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Meta Description" htmlFor="page-seo-desc">
                <textarea
                  id="page-seo-desc"
                  rows={3}
                  value={seo.draftDescription}
                  onChange={(e) => {
                    setSeo({ ...seo, draftDescription: e.target.value });
                    setDirty(true);
                  }}
                  className={adminTextareaClass}
                />
              </FormField>
              <FormField label="Open Graph Title" htmlFor="page-og-title">
                <input
                  id="page-og-title"
                  value={seo.draftOgTitle}
                  onChange={(e) => {
                    setSeo({ ...seo, draftOgTitle: e.target.value });
                    setDirty(true);
                  }}
                  className={adminInputClass}
                />
              </FormField>
              <FormField label="Open Graph Description" htmlFor="page-og-desc">
                <textarea
                  id="page-og-desc"
                  rows={2}
                  value={seo.draftOgDescription}
                  onChange={(e) => {
                    setSeo({ ...seo, draftOgDescription: e.target.value });
                    setDirty(true);
                  }}
                  className={adminTextareaClass}
                />
              </FormField>
              <FormField label="Canonical Path" htmlFor="page-canonical">
                <input
                  id="page-canonical"
                  value={seo.canonicalPath}
                  onChange={(e) => {
                    setSeo({ ...seo, canonicalPath: e.target.value });
                    setDirty(true);
                  }}
                  className={adminInputClass}
                />
              </FormField>
              <label className="inline-flex items-center gap-2 text-xs text-[#232923]">
                <input
                  type="checkbox"
                  checked={seo.noindex}
                  onChange={(e) => {
                    setSeo({ ...seo, noindex: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#263E32]"
                />
                Exclude from search indexing &amp; sitemap (noindex)
              </label>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

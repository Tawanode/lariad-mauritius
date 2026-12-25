"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  History,
  Maximize2,
  Minimize2,
  Monitor,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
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
import {
  selectNextSectionAfterDelete,
  type CmsPreviewMode,
} from "@/lib/cms/preview-state";
import {
  CMS_PREVIEW_CHANNEL,
  isTrustedPreviewOrigin,
  parseFrameToParentMessage,
  type PreviewSectionRect,
} from "@/lib/cms/preview-bridge";
import {
  PREVIEW_VIEWPORT_WIDTHS,
  PREVIEW_ZOOM_PRESETS,
  computeCanvasScale,
  computeScaledFrameBox,
  computeScaledSectionScrollTop,
  type PreviewViewport,
  type PreviewZoomMode,
} from "@/lib/cms/preview-canvas";
import type { PublicLocale } from "@/lib/i18n/config";
import {
  FormField,
  adminInputClass,
  adminTextareaClass,
} from "@/components/admin/ui/FormPrimitives";
import { StatusBadge } from "@/components/admin/ui/StatusBadge";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { buildPublicSiteUrl } from "@/lib/public-url";
import { translateAdminText } from "@/lib/admin/local-translator";
import { translateCmsSectionContent } from "@/lib/admin/section-translator";
import { TranslatorToolbar } from "./TranslatorToolbar";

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

const toolbarSecondaryBtn =
  "inline-flex items-center gap-1.5 rounded-[4px] border border-[#E6D4B7] bg-white hover:bg-[#F8F5EE] px-2.5 py-1.5 text-xs font-medium text-[#232923] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap";

const toolbarPrimaryBtn =
  "inline-flex items-center gap-1.5 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-3 py-1.5 text-xs font-semibold text-[#F8F5EE] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap";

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

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const compareFrIframeRef = useRef<HTMLIFrameElement | null>(null);
  const canvasScrollRef = useRef<HTMLDivElement | null>(null);
  const skipNextAutoScrollRef = useRef(false);
  const frameReadyRef = useRef(false);
  const compareFrReadyRef = useRef(false);
  const autoTranslateTimerRef = useRef<number | null>(null);

  const [title, setTitle] = useState(initialDetail.title);
  const [sections, setSections] = useState<CmsSectionPayload[]>(initialDetail.sections);
  const [seo, setSeo] = useState(initialDetail.seo);
  const [seoFr, setSeoFr] = useState(initialDetail.seoFr);
  const [seoLocale, setSeoLocale] = useState<PublicLocale>("en");
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    title: initialDetail.title,
    sections: initialDetail.sections,
    seo: initialDetail.seo,
    seoFr: initialDetail.seoFr,
  }));
  const [draftVersion, setDraftVersion] = useState(initialDetail.draftVersion);
  const [status, setStatus] = useState(initialDetail.status);
  const [hasUnpublished, setHasUnpublished] = useState(initialDetail.hasUnpublishedChanges);

  const [selectedId, setSelectedId] = useState<string | null>(
    initialDetail.sections.find((s) => !s.isDeletedDraft)?.id ?? null
  );
  const [settingsTab, setSettingsTab] = useState<"section" | "seo">("section");
  const [mobilePanel, setMobilePanel] = useState<"sections" | "preview" | "settings">("preview");
  const [viewport, setViewport] = useState<PreviewViewport>("desktop");
  const [previewMode, setPreviewMode] = useState<CmsPreviewMode>("full");
  const [zoomMode, setZoomMode] = useState<PreviewZoomMode>("fit-width");
  const [previewLocaleMode, setPreviewLocaleMode] = useState<"en" | "fr" | "compare">("en");
  const [contentLocale, setContentLocale] = useState<PublicLocale>("en");
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [scrollNonce, setScrollNonce] = useState(0);

  const [showAddPicker, setShowAddPicker] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [changeSummary, setChangeSummary] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  // Canvas and iframe metrics for proportional scaling & accurate scrolling
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>({
    width: 900,
    height: 700,
  });
  const [frameMetrics, setFrameMetrics] = useState<{
    contentHeight: number;
    sectionRects: Record<string, PreviewSectionRect>;
  }>({
    contentHeight: 900,
    sectionRects: {},
  });

  const serverKey = `${initialDetail.id}:${initialDetail.draftVersion}:${initialDetail.updatedAt}:${initialDetail.hasUnpublishedChanges}`;
  const [lastServerKey, setLastServerKey] = useState(serverKey);
  if (serverKey !== lastServerKey) {
    setLastServerKey(serverKey);
    setTitle(initialDetail.title);
    setSections(initialDetail.sections);
    setSeo(initialDetail.seo);
    setSeoFr(initialDetail.seoFr);
    setSavedSnapshot({
      title: initialDetail.title,
      sections: initialDetail.sections,
      seo: initialDetail.seo,
      seoFr: initialDetail.seoFr,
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

  // Measure the available centre canvas area whenever panels collapse/expand or window resizes
  useEffect(() => {
    const el = canvasScrollRef.current;
    if (!el) return;
    const updateSize = () => {
      setCanvasSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [leftOpen, rightOpen, expandedPreview, mobilePanel]);

  // Push current unsaved draft payload to the isolated preview iframe(s) (zero reloads)
  const postSyncToFrame = useCallback(() => {
    if (typeof window === "undefined") return;
    const primaryLocale: PublicLocale =
      previewLocaleMode === "compare" ? "en" : previewLocaleMode;

    const frameWindow = iframeRef.current?.contentWindow;
    if (frameWindow) {
      frameWindow.postMessage(
        {
          channel: CMS_PREVIEW_CHANNEL,
          type: "CMS_PREVIEW_SYNC",
          payload: {
            title,
            sections: activeSections,
            mediaMap,
            locale: primaryLocale,
            previewMode,
            selectedSectionId: selectedId,
            bookingComReview: basePreviewData.bookingComReview ?? null,
          },
        },
        window.location.origin
      );
    }

    if (previewLocaleMode === "compare") {
      const frWindow = compareFrIframeRef.current?.contentWindow;
      if (frWindow) {
        frWindow.postMessage(
          {
            channel: CMS_PREVIEW_CHANNEL,
            type: "CMS_PREVIEW_SYNC",
            payload: {
              title,
              sections: activeSections,
              mediaMap,
              locale: "fr",
              previewMode,
              selectedSectionId: selectedId,
              bookingComReview: basePreviewData.bookingComReview ?? null,
            },
          },
          window.location.origin
        );
      }
    }
  }, [
    title,
    activeSections,
    mediaMap,
    previewLocaleMode,
    previewMode,
    selectedId,
    basePreviewData.bookingComReview,
  ]);

  // Lightweight 60ms debounce for rapid typing while keeping instant responsiveness
  useEffect(() => {
    if (!frameReadyRef.current && !compareFrReadyRef.current) return;
    const timer = window.setTimeout(postSyncToFrame, 60);
    return () => window.clearTimeout(timer);
  }, [postSyncToFrame]);

  // Listen for validated same-origin messages from the preview iframe(s)
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedPreviewOrigin(event.origin, window.location.origin)) return;
      const isPrimary = event.source === iframeRef.current?.contentWindow;
      const isCompareFr = event.source === compareFrIframeRef.current?.contentWindow;
      if (!isPrimary && !isCompareFr) return;
      const msg = parseFrameToParentMessage(event.data);
      if (!msg) return;

      if (msg.type === "CMS_PREVIEW_READY") {
        if (isPrimary) frameReadyRef.current = true;
        if (isCompareFr) compareFrReadyRef.current = true;
        postSyncToFrame();
        return;
      }

      if (msg.type === "CMS_PREVIEW_METRICS" && isPrimary) {
        setFrameMetrics({
          contentHeight: msg.contentHeight,
          sectionRects: msg.sectionRects,
        });
        return;
      }

      if (msg.type === "CMS_PREVIEW_SELECT") {
        skipNextAutoScrollRef.current = true;
        setSelectedId(msg.sectionId);
        setSettingsTab("section");
        if (!expandedPreview && !rightOpen) {
          setRightOpen(true);
        }
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [postSyncToFrame, expandedPreview, rightOpen]);

  const effectiveCanvasWidth =
    previewLocaleMode === "compare"
      ? Math.max(320, Math.floor((canvasSize.width - 24) / 2))
      : canvasSize.width;

  const selectedRectHeight =
    selectedId && frameMetrics.sectionRects[selectedId]
      ? frameMetrics.sectionRects[selectedId].height
      : frameMetrics.contentHeight;

  const scale = useMemo(
    () =>
      computeCanvasScale({
        zoom: zoomMode,
        viewport,
        canvasWidth: effectiveCanvasWidth,
        canvasHeight: canvasSize.height,
        sectionHeight: selectedRectHeight,
        padding: 32,
      }),
    [zoomMode, viewport, effectiveCanvasWidth, canvasSize.height, selectedRectHeight]
  );

  const frameBox = useMemo(
    () =>
      computeScaledFrameBox({
        viewport,
        contentHeight: frameMetrics.contentHeight,
        scale,
      }),
    [viewport, frameMetrics.contentHeight, scale]
  );

  // Scroll ONLY the centre canvas container when selecting a section or changing preview mode
  useEffect(() => {
    const container = canvasScrollRef.current;
    if (!container) return;

    if (previewMode === "selected") {
      container.scrollTo({ top: 0, behavior: "auto" });
      return;
    }

    if (!selectedId) return;
    if (skipNextAutoScrollRef.current) {
      skipNextAutoScrollRef.current = false;
      return;
    }

    const rect = frameMetrics.sectionRects[selectedId];
    if (!rect) return;

    const targetScrollTop = computeScaledSectionScrollTop({
      sectionTopUnscaled: rect.top,
      scale,
      canvasPaddingTop: 16,
      inset: 12,
    });
    container.scrollTo({ top: targetScrollTop, behavior: "smooth" });
  }, [selectedId, previewMode, scrollNonce, scale, frameMetrics.sectionRects]);

  const mutateSections = (updater: (prev: CmsSectionPayload[]) => CmsSectionPayload[]) => {
    setSections(updater);
    setDirty(true);
    setHasUnpublished(true);
  };

  const runSectionTranslation = useCallback(
    async (
      targetSection: CmsSectionPayload,
      direction: { source: PublicLocale; target: PublicLocale },
      force: boolean
    ) => {
      setTranslating(true);
      setTranslationError(null);
      const res = await translateCmsSectionContent({
        section: targetSection,
        sourceLocale: direction.source,
        targetLocale: direction.target,
        force,
        translate: (text, src, dst) =>
          translateAdminText({
            text,
            sourceLocale: src,
            targetLocale: dst,
            allowCloudflareFallback: false,
          }),
      });
      setTranslating(false);

      if (res.skippedLocked) {
        if (force === false) return;
      }
      if (res.error) {
        setTranslationError(res.error);
        return;
      }
      if (res.translatedCount > 0) {
        setSections((prev) =>
          prev.map((p) => (p.id === res.section.id ? res.section : p))
        );
        setDirty(true);
        setHasUnpublished(true);
      }
    },
    []
  );

  const handleSectionChange = (next: CmsSectionPayload) => {
    mutateSections((prev) => prev.map((p) => (p.id === next.id ? next : p)));

    if (autoTranslate && next.content?.translationLocked !== true) {
      if (autoTranslateTimerRef.current) {
        window.clearTimeout(autoTranslateTimerRef.current);
      }
      const targetLocale: PublicLocale = contentLocale === "en" ? "fr" : "en";
      autoTranslateTimerRef.current = window.setTimeout(() => {
        void runSectionTranslation(
          next,
          { source: contentLocale, target: targetLocale },
          false
        );
      }, 650);
    }
  };

  useEffect(() => {
    return () => {
      if (autoTranslateTimerRef.current) {
        window.clearTimeout(autoTranslateTimerRef.current);
      }
    };
  }, []);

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
    setScrollNonce((n) => n + 1);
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
    const nextSections = [...activeSections, ...deletedSections].map((s, idx) => ({
      ...s,
      sortOrder: idx,
    }));
    const hasFrSeo =
      seoFr.draftTitle.trim() ||
      seoFr.draftDescription.trim() ||
      seoFr.draftOgTitle.trim() ||
      seoFr.draftOgDescription.trim();
    const res = await saveCmsDraftAction({
      pageId: initialDetail.id,
      title,
      expectedDraftVersion: draftVersion,
      sections: nextSections,
      seo,
      ...(hasFrSeo ? { seoFr } : {}),
    });
    setBusy(null);
    if (!res.ok) {
      pushToast({ tone: "error", title: "Save failed", description: res.error });
      return null;
    }
    setDraftVersion(res.data.draftVersion);
    setSavedSnapshot({ title, sections: nextSections, seo, seoFr });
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
    const cleanPublished = sections.filter((s) => !s.isDeletedDraft);
    setDraftVersion(res.data.draftVersion);
    setStatus("published");
    setHasUnpublished(false);
    setDirty(false);
    setSections(cleanPublished);
    setSavedSnapshot({ title, sections: cleanPublished, seo, seoFr });
    setChangeSummary("");
    pushToast({
      tone: "success",
      title: `Published Version ${res.data.versionNumber}`,
      description: "Live website updated immediately.",
    });
  };

  const handleDiscard = async () => {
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
      setSeoFr(savedSnapshot.seoFr);
      setSelectedId((prev) =>
        savedSnapshot.sections.some((s) => s.id === prev && !s.isDeletedDraft)
          ? prev
          : (savedSnapshot.sections.find((s) => !s.isDeletedDraft)?.id ?? null)
      );
      setDirty(false);
      setHasUnpublished(
        initialDetail.hasUnpublishedChanges ||
          draftVersion !== (initialDetail.publishedVersion ?? 0)
      );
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
        seoFr: initialDetail.seoFr,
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

  const showLeftPanel = !expandedPreview && leftOpen;
  const showRightPanel = !expandedPreview && rightOpen;

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col bg-[#F8F5EE] text-[#232923]">
      {/* Sticky Compact Top Toolbar */}
      <header className="shrink-0 z-30 border-b border-[#E6D4B7] bg-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/admin/pages"
            className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/70 hover:bg-[#F8F5EE] px-2.5 py-1.5 text-xs font-semibold text-[#263E32] transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Back to Website Pages</span>
            <span className="sm:hidden">Pages</span>
          </Link>

          <input
            aria-label="Page title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setDirty(true);
            }}
            className="font-semibold text-sm text-[#232923] border-b border-transparent hover:border-[#D8CBB3] focus:border-[#263E32] focus:outline-none px-1 py-0.5 w-[140px] sm:w-[190px] truncate"
          />

          <StatusBadge status={status} />

          {(hasUnpublished || dirty) && (
            <span className="rounded bg-[#B87D3B]/15 px-2 py-0.5 text-[11px] font-semibold text-[#6B4214] whitespace-nowrap">
              {dirty ? "Unsaved edits" : "Unpublished draft"}
            </span>
          )}
          <span className="hidden md:inline text-[11px] text-[#62685F] whitespace-nowrap">
            v{draftVersion}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <input
            aria-label="Optional publish change summary"
            placeholder="Publish note…"
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            className="hidden 2xl:block w-44 h-7 rounded-[4px] border border-[#E6D4B7] px-2 text-xs focus:border-[#263E32] focus:outline-none"
          />

          <Link
            href={`/admin/pages/${initialDetail.id}/revisions`}
            className={toolbarSecondaryBtn}
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Revisions</span>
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
            className={toolbarSecondaryBtn}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">
              {dirty ? "Preview (Saved)" : "Preview Tab"}
            </span>
          </Link>

          {publicPath && status === "published" && (
            <a
              href={buildPublicSiteUrl(publicPath)}
              target="_blank"
              rel="noopener noreferrer"
              className={toolbarSecondaryBtn}
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Live</span>
            </a>
          )}

          {(dirty || (initialDetail.publishedVersion && hasUnpublished)) && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleDiscard}
              className={toolbarSecondaryBtn}
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dirty ? "Discard Unsaved" : "Discard Draft"}</span>
            </button>
          )}

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleSaveDraft}
            className={toolbarSecondaryBtn}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{busy === "save" ? "Saving…" : "Save Draft"}</span>
          </button>

          {canPublish && (
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePublish}
              className={toolbarPrimaryBtn}
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{busy === "publish" ? "Publishing…" : "Publish"}</span>
            </button>
          )}
        </div>
      </header>

      {/* Mobile / Smaller Screen Panel Switcher (< lg) */}
      <div className="flex lg:hidden shrink-0 border-b border-[#E6D4B7] bg-white px-2 py-1.5 gap-1">
        {(["sections", "preview", "settings"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobilePanel(tab)}
            className={`flex-1 rounded-[4px] py-1.5 text-xs font-semibold capitalize cursor-pointer ${
              mobilePanel === tab
                ? "bg-[#263E32] text-[#F8F5EE]"
                : "text-[#62685F] hover:bg-[#F8F5EE]"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Full-Screen 3-Column Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Panel: Section Navigator (248px, collapsible, independently scrollable) */}
        <aside
          aria-label="Page sections"
          className={`border-r border-[#E6D4B7] bg-white flex-col min-h-0 ${
            mobilePanel === "sections" ? "flex w-full" : "hidden"
          } ${showLeftPanel ? "lg:flex lg:w-[248px] lg:shrink-0" : "lg:hidden"}`}
        >
          <div className="shrink-0 flex items-center justify-between border-b border-[#E6D4B7]/70 px-3 py-2.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#232923]">
              Sections ({activeSections.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddPicker((v) => !v)}
              className="inline-flex items-center gap-1 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] px-2 py-1 text-[11px] font-semibold text-[#F8F5EE] cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-2.5">
            {showAddPicker && (
              <div className="max-h-60 overflow-y-auto rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE]/80 p-1.5 space-y-1">
                {CMS_SECTION_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addSection(type)}
                    className="w-full text-left rounded-[4px] px-2 py-1.5 text-xs hover:bg-white transition-colors cursor-pointer"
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

            <ul className="space-y-1.5">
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
                    className={`rounded-[5px] border p-2 transition-colors ${
                      isSelected
                        ? "border-[#263E32] bg-[#263E32]/[0.06] shadow-2xs"
                        : "border-[#E6D4B7]/90 bg-white hover:bg-[#F8F5EE]/70"
                    }`}
                  >
                    <div className="flex items-start gap-1.5">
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
                          setMobilePanel("preview");
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#232923] truncate">
                          {meta?.label ?? sec.sectionType}
                        </p>
                        <p className="text-[11px] text-[#62685F] truncate">
                          {String(
                            sec.content?.heading || sec.content?.eyebrow || "Untitled section"
                          )}
                        </p>
                      </button>
                      {!sec.isVisible && (
                        <span className="rounded bg-[#F8F5EE] border border-[#E6D4B7] px-1 py-0.5 text-[9px] font-medium text-[#62685F]">
                          Hidden
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 pt-1.5 border-t border-[#F8F5EE] flex items-center justify-end gap-0.5">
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
                            prev.map((p) =>
                              p.id === sec.id ? { ...p, isVisible: !p.isVisible } : p
                            )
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
                          setScrollNonce((n) => n + 1);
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
                            prev.map((p) =>
                              p.id === sec.id ? { ...p, isDeletedDraft: true } : p
                            )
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
              <div className="pt-2.5 border-t border-[#E6D4B7] space-y-1.5">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-[#62685F]">
                  Removed in Draft ({deletedSections.length})
                </p>
                {deletedSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between gap-2 rounded-[4px] bg-[#F8F5EE] px-2 py-1.5 text-[11px]"
                  >
                    <span className="truncate text-[#62685F] line-through">
                      {SECTION_REGISTRY_META[sec.sectionType]?.label ?? sec.sectionType}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        mutateSections((prev) =>
                          prev.map((p) =>
                            p.id === sec.id ? { ...p, isDeletedDraft: false } : p
                          )
                        )
                      }
                      className="inline-flex items-center gap-1 font-semibold text-[#263E32] cursor-pointer shrink-0"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}

            {!initialDetail.isSystemPage && canPublish && status !== "archived" && (
              <div className="pt-2.5 border-t border-[#E6D4B7]">
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm("Unpublish / archive this custom page?")) return;
                    const res = await setCmsPageStatusAction(initialDetail.id, "archived");
                    if (!res.ok)
                      pushToast({ tone: "error", title: "Failed", description: res.error });
                    else {
                      setStatus("archived");
                      pushToast({ tone: "success", title: "Page archived" });
                    }
                  }}
                  className="text-[11px] text-[#9E3A2A] hover:underline cursor-pointer"
                >
                  Archive Page
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* Centre Panel: Isolated Scaled Website Preview Canvas (Primary Focus) */}
        <section
          aria-label="Live draft preview"
          className={`flex-1 min-w-0 flex-col min-h-0 bg-[#EAE4D7] ${
            mobilePanel === "preview" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Compact Canvas Controls Bar */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#E6D4B7] bg-white/95 px-3 py-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (expandedPreview) {
                    setExpandedPreview(false);
                    setLeftOpen(true);
                  } else {
                    setLeftOpen((v) => !v);
                  }
                }}
                aria-label={showLeftPanel ? "Collapse sections panel" : "Expand sections panel"}
                title={showLeftPanel ? "Hide sections panel" : "Show sections panel"}
                className="hidden lg:inline-flex p-1.5 rounded-[4px] border border-[#E6D4B7] text-[#263E32] hover:bg-[#F8F5EE] cursor-pointer"
              >
                {showLeftPanel ? (
                  <PanelLeftClose className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <PanelLeftOpen className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>

              {/* Preview Mode: Full Page vs Selected Section */}
              <div
                role="group"
                aria-label="Preview mode"
                className="inline-flex rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE] p-0.5 text-[11px]"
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

              {/* Viewport Width Switcher: 1440 / 768 / 390 */}
              <div
                role="group"
                aria-label="Preview viewport"
                className="inline-flex items-center rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE] p-0.5 gap-0.5"
              >
                {(
                  [
                    { id: "desktop", Icon: Monitor, label: "Desktop preview (1440px)" },
                    { id: "tablet", Icon: Tablet, label: "Tablet preview (768px)" },
                    { id: "mobile", Icon: Smartphone, label: "Mobile preview (390px)" },
                  ] as const
                ).map(({ id, Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-pressed={viewport === id}
                    onClick={() => setViewport(id)}
                    className={`p-1 rounded-[3px] cursor-pointer ${
                      viewport === id
                        ? "bg-[#263E32] text-[#F8F5EE]"
                        : "text-[#62685F] hover:bg-white"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ))}
                <span className="hidden xl:inline px-1.5 text-[10px] font-medium text-[#62685F] tabular-nums">
                  {PREVIEW_VIEWPORT_WIDTHS[viewport]}px
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {/* Zoom Selector + Live Scale Readout */}
              <div className="inline-flex items-center gap-1">
                <select
                  aria-label="Preview zoom"
                  value={String(zoomMode)}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "fit-width" || val === "fit-section") {
                      setZoomMode(val);
                    } else {
                      setZoomMode(Number(val) as PreviewZoomMode);
                    }
                  }}
                  className="h-7 rounded-[4px] border border-[#E6D4B7] bg-white px-2 text-[11px] font-medium text-[#232923] focus:border-[#263E32] focus:outline-none cursor-pointer"
                >
                  {PREVIEW_ZOOM_PRESETS.map((preset) => (
                    <option key={String(preset.value)} value={String(preset.value)}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <span className="text-[10px] font-semibold text-[#62685F] tabular-nums min-w-[32px] text-right">
                  {Math.round(scale * 100)}%
                </span>
              </div>

              {/* Website Preview Language (EN | FR | Compare side-by-side) */}
              <div
                role="group"
                aria-label="Preview language"
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#E6D4B7] bg-[#F8F5EE] px-1.5 py-0.5 text-[10px]"
              >
                <span className="text-[#62685F] font-medium hidden sm:inline">Preview:</span>
                {(
                  [
                    { id: "en", label: "EN" },
                    { id: "fr", label: "FR" },
                    { id: "compare", label: "EN + FR" },
                  ] as const
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    translate="no"
                    aria-pressed={previewLocaleMode === id}
                    onClick={() => setPreviewLocaleMode(id)}
                    className={`notranslate rounded-[3px] px-1.5 py-0.5 font-semibold uppercase cursor-pointer ${
                      previewLocaleMode === id
                        ? "bg-[#263E32] text-[#F8F5EE]"
                        : "text-[#62685F] hover:text-[#232923]"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Expand Preview Toggle */}
              <button
                type="button"
                onClick={() => setExpandedPreview((v) => !v)}
                aria-pressed={expandedPreview}
                title={expandedPreview ? "Exit expanded preview" : "Expand preview canvas"}
                className={`hidden lg:inline-flex items-center gap-1 rounded-[4px] border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                  expandedPreview
                    ? "border-[#263E32] bg-[#263E32] text-[#F8F5EE]"
                    : "border-[#E6D4B7] bg-white text-[#232923] hover:bg-[#F8F5EE]"
                }`}
              >
                {expandedPreview ? (
                  <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span className="hidden xl:inline">
                  {expandedPreview ? "Exit Expand" : "Expand"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (expandedPreview) {
                    setExpandedPreview(false);
                    setRightOpen(true);
                  } else {
                    setRightOpen((v) => !v);
                  }
                }}
                aria-label={showRightPanel ? "Collapse settings panel" : "Expand settings panel"}
                title={showRightPanel ? "Hide settings panel" : "Show settings panel"}
                className="hidden lg:inline-flex p-1.5 rounded-[4px] border border-[#E6D4B7] text-[#263E32] hover:bg-[#F8F5EE] cursor-pointer"
              >
                {showRightPanel ? (
                  <PanelRightClose className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <PanelRightOpen className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {previewMode === "full" && selectedSection && !selectedSection.isVisible && (
            <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#B87D3B]/35 bg-[#B87D3B]/10 px-3.5 py-1.5 text-[11px] text-[#6B4214]">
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

          {/* Scrollable Scaled Canvas (Single or EN/FR Comparison) */}
          <div
            ref={canvasScrollRef}
            className="flex-1 min-h-0 overflow-auto p-4 flex justify-center items-start gap-4"
          >
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              {previewLocaleMode === "compare" && (
                <span
                  translate="no"
                  className="notranslate rounded bg-[#263E32] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F8F5EE]"
                >
                  English (EN)
                </span>
              )}
              <div
                style={{
                  width: `${frameBox.scaledWidth}px`,
                  height: `${frameBox.scaledHeight}px`,
                }}
                className="relative shrink-0 rounded-[4px] bg-[#F8F5EE] shadow-[0_8px_30px_rgba(20,35,28,0.14)] ring-1 ring-[#263E32]/15 overflow-hidden"
              >
                <iframe
                  ref={iframeRef}
                  title={`Live draft preview of ${title}`}
                  src={`/admin/pages/${initialDetail.id}/preview-frame`}
                  scrolling="no"
                  style={{
                    width: `${frameBox.unscaledWidth}px`,
                    height: `${frameBox.unscaledHeight}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                    border: 0,
                    display: "block",
                  }}
                />
              </div>
            </div>

            {previewLocaleMode === "compare" && (
              <div className="flex flex-col items-center gap-1.5 shrink-0">
                <span
                  translate="no"
                  className="notranslate rounded bg-[#263E32] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#F8F5EE]"
                >
                  Français (FR)
                </span>
                <div
                  style={{
                    width: `${frameBox.scaledWidth}px`,
                    height: `${frameBox.scaledHeight}px`,
                  }}
                  className="relative shrink-0 rounded-[4px] bg-[#F8F5EE] shadow-[0_8px_30px_rgba(20,35,28,0.14)] ring-1 ring-[#263E32]/15 overflow-hidden"
                >
                  <iframe
                    ref={compareFrIframeRef}
                    title={`Live French draft preview of ${title}`}
                    src={`/admin/pages/${initialDetail.id}/preview-frame`}
                    scrolling="no"
                    style={{
                      width: `${frameBox.unscaledWidth}px`,
                      height: `${frameBox.unscaledHeight}px`,
                      transform: `scale(${scale})`,
                      transformOrigin: "top left",
                      border: 0,
                      display: "block",
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Panel: Section Settings & Page SEO (344px, collapsible, independently scrollable) */}
        <aside
          aria-label="Section settings and SEO"
          className={`border-l border-[#E6D4B7] bg-white flex-col min-h-0 ${
            mobilePanel === "settings" ? "flex w-full" : "hidden"
          } ${showRightPanel ? "lg:flex lg:w-[344px] lg:shrink-0" : "lg:hidden"}`}
        >
          <div className="shrink-0 border-b border-[#E6D4B7]/70 p-2.5">
            <div className="flex rounded-[4px] border border-[#E6D4B7] p-0.5 bg-[#F8F5EE]">
              <button
                type="button"
                onClick={() => setSettingsTab("section")}
                className={`flex-1 rounded-[3px] py-1.5 text-xs font-semibold cursor-pointer ${
                  settingsTab === "section"
                    ? "bg-white text-[#232923] shadow-2xs"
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
                    ? "bg-white text-[#232923] shadow-2xs"
                    : "text-[#62685F]"
                }`}
              >
                Page SEO
              </button>
            </div>
            {previewLocaleMode !== "compare" &&
              previewLocaleMode !== contentLocale &&
              settingsTab === "section" && (
                <p className="mt-2 rounded-[4px] bg-[#F8F5EE] border border-[#E6D4B7]/80 px-2.5 py-1.5 text-[10px] leading-snug text-[#62685F]">
                  Editing {contentLocale.toUpperCase()} content while previewing{" "}
                  {previewLocaleMode.toUpperCase()}. Switch Edit Language or use EN + FR Compare to inspect both side-by-side.
                </p>
              )}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {settingsTab === "section" ? (
              selectedSection ? (
                <>
                  <TranslatorToolbar
                    sourceLocale={contentLocale}
                    autoTranslate={autoTranslate}
                    onToggleAutoTranslate={setAutoTranslate}
                    translating={translating}
                    lastError={translationError}
                    onTranslateNow={(dir) =>
                      void runSectionTranslation(selectedSection, dir, true)
                    }
                  />
                  <SectionSettingsForm
                    section={selectedSection}
                    mediaOptions={mediaOptions}
                    previewData={basePreviewData}
                    contentLocale={contentLocale}
                    onChangeContentLocale={setContentLocale}
                    onChange={handleSectionChange}
                  />
                </>
              ) : (
                <p className="py-10 text-center text-xs text-[#62685F]">
                  Select a section from the left panel or click any section in the preview to edit its content, image, buttons, or design tokens.
                </p>
              )
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 rounded-[5px] border border-[#E6D4B7] bg-[#F8F5EE]/70 px-2.5 py-1.5">
                  <span className="text-[11px] font-semibold text-[#232923]">
                    SEO Language
                  </span>
                  <div
                    role="group"
                    aria-label="SEO metadata language"
                    className="inline-flex rounded-[4px] border border-[#E6D4B7] bg-white p-0.5 text-[10px]"
                  >
                    {(["en", "fr"] as const).map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        translate="no"
                        onClick={() => setSeoLocale(loc)}
                        className={`notranslate rounded-[3px] px-2 py-0.5 font-semibold uppercase cursor-pointer ${
                          seoLocale === loc
                            ? "bg-[#263E32] text-[#F8F5EE]"
                            : "text-[#62685F] hover:text-[#232923]"
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>

                {seoLocale === "en" ? (
                  <>
                    <FormField label="SEO Title (EN)" htmlFor="page-seo-title">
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
                    <FormField label="Meta Description (EN)" htmlFor="page-seo-desc">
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
                    <FormField label="Open Graph Title (EN)" htmlFor="page-og-title">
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
                    <FormField label="Open Graph Description (EN)" htmlFor="page-og-desc">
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
                    <FormField label="Canonical Path (EN)" htmlFor="page-canonical">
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
                  </>
                ) : (
                  <>
                    <FormField label="SEO Title (FR)" htmlFor="page-seo-title-fr">
                      <input
                        id="page-seo-title-fr"
                        value={seoFr.draftTitle}
                        onChange={(e) => {
                          setSeoFr({ ...seoFr, draftTitle: e.target.value });
                          setDirty(true);
                        }}
                        placeholder="Titre SEO en français…"
                        className={adminInputClass}
                      />
                    </FormField>
                    <FormField label="Meta Description (FR)" htmlFor="page-seo-desc-fr">
                      <textarea
                        id="page-seo-desc-fr"
                        rows={3}
                        value={seoFr.draftDescription}
                        onChange={(e) => {
                          setSeoFr({ ...seoFr, draftDescription: e.target.value });
                          setDirty(true);
                        }}
                        placeholder="Meta description en français…"
                        className={adminTextareaClass}
                      />
                    </FormField>
                    <FormField label="Open Graph Title (FR)" htmlFor="page-og-title-fr">
                      <input
                        id="page-og-title-fr"
                        value={seoFr.draftOgTitle}
                        onChange={(e) => {
                          setSeoFr({ ...seoFr, draftOgTitle: e.target.value });
                          setDirty(true);
                        }}
                        className={adminInputClass}
                      />
                    </FormField>
                    <FormField label="Open Graph Description (FR)" htmlFor="page-og-desc-fr">
                      <textarea
                        id="page-og-desc-fr"
                        rows={2}
                        value={seoFr.draftOgDescription}
                        onChange={(e) => {
                          setSeoFr({ ...seoFr, draftOgDescription: e.target.value });
                          setDirty(true);
                        }}
                        className={adminTextareaClass}
                      />
                    </FormField>
                    <FormField label="Canonical Path (FR)" htmlFor="page-canonical-fr">
                      <input
                        id="page-canonical-fr"
                        value={seoFr.canonicalPath}
                        onChange={(e) => {
                          setSeoFr({ ...seoFr, canonicalPath: e.target.value });
                          setDirty(true);
                        }}
                        className={adminInputClass}
                      />
                    </FormField>
                  </>
                )}

                <label className="inline-flex items-center gap-2 text-xs text-[#232923]">
                  <input
                    type="checkbox"
                    checked={seo.noindex}
                    onChange={(e) => {
                      setSeo({ ...seo, noindex: e.target.checked });
                      setSeoFr({ ...seoFr, noindex: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#263E32]"
                  />
                  Exclude from search indexing &amp; sitemap (noindex)
                </label>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

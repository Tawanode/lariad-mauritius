"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CmsRenderData } from "@/lib/cms/render-types";
import {
  buildDraftPreviewData,
  type CmsPreviewMode,
} from "@/lib/cms/preview-state";
import {
  CMS_PREVIEW_CHANNEL,
  isTrustedPreviewOrigin,
  parseParentToFrameMessage,
  type CmsPreviewSyncPayload,
  type FrameToParentMessage,
  type PreviewSectionRect,
} from "@/lib/cms/preview-bridge";
import { CmsPageRenderer } from "@/components/cms/CmsPageRenderer";
import Footer from "@/components/layout/Footer";

export function PreviewFrameClient({
  initialRenderData,
}: {
  initialRenderData: CmsRenderData;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [syncState, setSyncState] = useState<CmsPreviewSyncPayload>(() => ({
    title: initialRenderData.title,
    sections: initialRenderData.sections,
    mediaMap: initialRenderData.mediaMap,
    locale: initialRenderData.locale ?? "en",
    previewMode: "full",
    selectedSectionId:
      initialRenderData.sections.find((s) => !s.isDeletedDraft)?.id ?? null,
    bookingComReview: initialRenderData.bookingComReview ?? null,
  }));

  const postToParent = useCallback((msg: FrameToParentMessage) => {
    if (typeof window === "undefined" || window.parent === window) return;
    window.parent.postMessage(msg, window.location.origin);
  }, []);

  const measureAndReport = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const rootRect = root.getBoundingClientRect();
    const contentHeight = Math.max(
      320,
      Math.ceil(Math.max(root.scrollHeight, rootRect.height))
    );
    const sectionRects: Record<string, PreviewSectionRect> = {};
    const nodes = root.querySelectorAll<HTMLElement>("[data-preview-section-id]");
    for (const el of nodes) {
      const id = el.dataset.previewSectionId;
      if (!id) continue;
      const r = el.getBoundingClientRect();
      sectionRects[id] = {
        top: Math.max(0, Math.round(r.top - rootRect.top)),
        height: Math.max(0, Math.round(r.height)),
      };
    }
    postToParent({
      channel: CMS_PREVIEW_CHANNEL,
      type: "CMS_PREVIEW_METRICS",
      contentHeight,
      sectionRects,
    });
  }, [postToParent]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedPreviewOrigin(event.origin, window.location.origin)) return;
      const parsed = parseParentToFrameMessage(event.data);
      if (!parsed) return;
      setSyncState(parsed.payload);
    };

    window.addEventListener("message", onMessage);
    postToParent({ channel: CMS_PREVIEW_CHANNEL, type: "CMS_PREVIEW_READY" });
    return () => window.removeEventListener("message", onMessage);
  }, [postToParent]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let rafId = 0;
    const scheduleMeasure = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        measureAndReport();
      });
    };

    scheduleMeasure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(root);

    // Also re-measure when images finish loading
    const onLoad = () => scheduleMeasure();
    root.addEventListener("load", onLoad, true);
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      root.removeEventListener("load", onLoad, true);
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [measureAndReport, syncState]);

  const handleSelectSection = useCallback(
    (sectionId: string) => {
      postToParent({
        channel: CMS_PREVIEW_CHANNEL,
        type: "CMS_PREVIEW_SELECT",
        sectionId,
      });
    },
    [postToParent]
  );

  const renderData = useMemo(
    () =>
      buildDraftPreviewData(initialRenderData, {
        title: syncState.title,
        sections: syncState.sections,
        mediaMap: syncState.mediaMap,
        locale: syncState.locale,
        bookingComReview: syncState.bookingComReview,
      }),
    [initialRenderData, syncState]
  );

  const mode: CmsPreviewMode = syncState.previewMode;

  return (
    <div
      ref={rootRef}
      className="w-full min-h-[320px] bg-[#F8F5EE] text-[#232923] overflow-x-hidden"
    >
      <CmsPageRenderer
        data={renderData}
        isPreview
        previewMode={mode}
        selectedSectionId={syncState.selectedSectionId}
        onSelectSection={handleSelectSection}
      />
      {mode === "full" && (
        <div className="pointer-events-none select-none">
          <Footer primaryProperty={initialRenderData.primaryProperty} />
        </div>
      )}
    </div>
  );
}

export type PreviewViewport = "desktop" | "tablet" | "mobile";

export type PreviewZoomMode =
  | "fit-width"
  | "fit-section"
  | 0.25
  | 0.5
  | 0.75
  | 1;

export const PREVIEW_VIEWPORT_WIDTHS: Record<PreviewViewport, number> = {
  desktop: 1440,
  tablet: 768,
  mobile: 390,
};

export const PREVIEW_ZOOM_PRESETS: ReadonlyArray<{
  value: PreviewZoomMode;
  label: string;
}> = [
  { value: "fit-width", label: "Fit Width" },
  { value: "fit-section", label: "Fit Section" },
  { value: 0.25, label: "25%" },
  { value: 0.5, label: "50%" },
  { value: 0.75, label: "75%" },
  { value: 1, label: "100%" },
];

/**
 * Computes the proportional CSS transform scale factor for the isolated
 * preview iframe given the available canvas dimensions and chosen zoom mode.
 */
export function computeCanvasScale({
  zoom,
  viewport,
  canvasWidth,
  canvasHeight,
  sectionHeight,
  padding = 32,
}: {
  zoom: PreviewZoomMode;
  viewport: PreviewViewport;
  canvasWidth: number;
  canvasHeight: number;
  sectionHeight?: number | null;
  padding?: number;
}): number {
  if (typeof zoom === "number") {
    return Math.min(1, Math.max(0.15, zoom));
  }

  const targetWidth = PREVIEW_VIEWPORT_WIDTHS[viewport];
  const availWidth = Math.max(200, canvasWidth - padding);
  const widthScale = Math.min(1, availWidth / targetWidth);

  if (zoom === "fit-section" && sectionHeight && sectionHeight > 0 && canvasHeight > padding) {
    const availHeight = Math.max(200, canvasHeight - padding);
    const heightScale = Math.min(1, availHeight / sectionHeight);
    return Math.max(0.15, Number(Math.min(widthScale, heightScale).toFixed(4)));
  }

  return Math.max(0.15, Number(widthScale.toFixed(4)));
}

/**
 * Computes the scaled outer footprint dimensions so the scroll container's
 * scrollbars match the visually scaled iframe height and width 1:1.
 */
export function computeScaledFrameBox({
  viewport,
  contentHeight,
  scale,
}: {
  viewport: PreviewViewport;
  contentHeight: number;
  scale: number;
}): {
  unscaledWidth: number;
  unscaledHeight: number;
  scaledWidth: number;
  scaledHeight: number;
} {
  const unscaledWidth = PREVIEW_VIEWPORT_WIDTHS[viewport];
  const unscaledHeight = Math.max(320, Math.round(contentHeight));
  return {
    unscaledWidth,
    unscaledHeight,
    scaledWidth: Math.round(unscaledWidth * scale),
    scaledHeight: Math.round(unscaledHeight * scale),
  };
}

/**
 * Computes the scrollTop offset inside the outer canvas scroll container
 * corresponding to a section's unscaled `top` offset inside the iframe.
 */
export function computeScaledSectionScrollTop({
  sectionTopUnscaled,
  scale,
  canvasPaddingTop = 16,
  inset = 12,
}: {
  sectionTopUnscaled: number;
  scale: number;
  canvasPaddingTop?: number;
  inset?: number;
}): number {
  return Math.max(
    0,
    Math.round(sectionTopUnscaled * scale + canvasPaddingTop - inset)
  );
}

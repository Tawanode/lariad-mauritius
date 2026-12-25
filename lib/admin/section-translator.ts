import type { CmsRepeatableItem, CmsSectionPayload } from "@/types/cms";
import type { PublicLocale } from "@/lib/i18n/config";

export type FieldTranslateFn = (
  text: string,
  sourceLocale: PublicLocale,
  targetLocale: PublicLocale
) => Promise<{ ok: boolean; text: string; error?: string }>;

export interface TranslateSectionResult {
  section: CmsSectionPayload;
  translatedCount: number;
  skippedLocked: boolean;
  error?: string;
}

/**
 * Translates all unlocked text fields of a CMS section between English and French
 * (`eyebrow`, `heading`, `subheading`, `breadcrumbLabel`, `imageAlt`, `body[]`,
 * `primaryCta.label`, `secondaryCta.label`, and repeatable `items[]`).
 *
 * Respects `content.translationLocked === true` (unless `force` is true) and
 * per-item `item.translationLocked === true` so manual human corrections are
 * never overwritten by automatic translation.
 */
export async function translateCmsSectionContent(params: {
  section: CmsSectionPayload;
  sourceLocale: PublicLocale;
  targetLocale: PublicLocale;
  translate: FieldTranslateFn;
  force?: boolean;
}): Promise<TranslateSectionResult> {
  const { section, sourceLocale, targetLocale, translate, force = false } = params;
  const c = { ...(section.content ?? {}) };

  if (sourceLocale === targetLocale) {
    return { section, translatedCount: 0, skippedLocked: false };
  }

  if (c.translationLocked === true && !force) {
    return { section, translatedCount: 0, skippedLocked: true };
  }

  let translatedCount = 0;
  let firstError: string | undefined;

  const runField = async (
    enKey: string,
    frKey: string
  ): Promise<void> => {
    const srcKey = sourceLocale === "en" ? enKey : frKey;
    const dstKey = targetLocale === "en" ? enKey : frKey;
    const srcVal = typeof c[srcKey] === "string" ? (c[srcKey] as string).trim() : "";
    if (!srcVal) return;

    const res = await translate(srcVal, sourceLocale, targetLocale);
    if (!res.ok) {
      if (!firstError) firstError = res.error ?? "Translation failed.";
      return;
    }
    if (res.text !== c[dstKey]) {
      c[dstKey] = res.text;
      translatedCount += 1;
    }
  };

  await runField("eyebrow", "eyebrowFr");
  await runField("heading", "headingFr");
  await runField("subheading", "subheadingFr");
  await runField("breadcrumbLabel", "breadcrumbLabelFr");
  await runField("imageAlt", "imageAltFr");

  // Body paragraphs (`editorial_split`)
  const srcBodyKey = sourceLocale === "en" ? "body" : "bodyFr";
  const dstBodyKey = targetLocale === "en" ? "body" : "bodyFr";
  if (Array.isArray(c[srcBodyKey])) {
    const srcArr = (c[srcBodyKey] as unknown[]).map((p) => String(p ?? ""));
    const dstArr = Array.isArray(c[dstBodyKey])
      ? (c[dstBodyKey] as unknown[]).map((p) => String(p ?? ""))
      : [];
    const nextDst: string[] = [];
    for (let i = 0; i < srcArr.length; i += 1) {
      const para = srcArr[i].trim();
      if (!para) {
        nextDst.push(dstArr[i] ?? "");
        continue;
      }
      const res = await translate(para, sourceLocale, targetLocale);
      if (!res.ok) {
        if (!firstError) firstError = res.error ?? "Translation failed.";
        nextDst.push(dstArr[i] ?? "");
      } else {
        nextDst.push(res.text);
        if (res.text !== dstArr[i]) translatedCount += 1;
      }
    }
    c[dstBodyKey] = nextDst;
  }

  // CTAs (`primaryCta`, `secondaryCta`)
  for (const ctaKey of ["primaryCta", "secondaryCta"] as const) {
    const cta = c[ctaKey];
    if (!cta || typeof cta !== "object") continue;
    const obj = { ...(cta as Record<string, unknown>) };
    const srcLabelKey = sourceLocale === "en" ? "label" : "labelFr";
    const dstLabelKey = targetLocale === "en" ? "label" : "labelFr";
    const srcLabel = typeof obj[srcLabelKey] === "string" ? (obj[srcLabelKey] as string).trim() : "";
    if (!srcLabel) continue;

    const res = await translate(srcLabel, sourceLocale, targetLocale);
    if (!res.ok) {
      if (!firstError) firstError = res.error ?? "Translation failed.";
      continue;
    }
    if (res.text !== obj[dstLabelKey]) {
      obj[dstLabelKey] = res.text;
      c[ctaKey] = obj;
      translatedCount += 1;
    }
  }

  // Repeatable items (respect per-item `translationLocked`)
  if (Array.isArray(c.items)) {
    const rawItems = c.items as CmsRepeatableItem[];
    const nextItems: CmsRepeatableItem[] = [];
    for (const item of rawItems) {
      if (item.translationLocked && !force) {
        nextItems.push(item);
        continue;
      }
      const updated: Record<string, unknown> = { ...item };
      for (const [enField, frField] of [
        ["label", "labelFr"],
        ["title", "titleFr"],
        ["description", "descriptionFr"],
        ["linkLabel", "linkLabelFr"],
      ] as const) {
        const srcK = sourceLocale === "en" ? enField : frField;
        const dstK = targetLocale === "en" ? enField : frField;
        const srcText = typeof updated[srcK] === "string" ? (updated[srcK] as string).trim() : "";
        if (!srcText) continue;
        const res = await translate(srcText, sourceLocale, targetLocale);
        if (!res.ok) {
          if (!firstError) firstError = res.error ?? "Translation failed.";
          continue;
        }
        if (res.text !== updated[dstK]) {
          updated[dstK] = res.text;
          translatedCount += 1;
        }
      }
      nextItems.push(updated as unknown as CmsRepeatableItem);
    }
    c.items = nextItems;
  }

  return {
    section: { ...section, content: c },
    translatedCount,
    skippedLocked: false,
    error: firstError,
  };
}

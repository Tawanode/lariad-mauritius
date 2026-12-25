"use client";

import type { PublicLocale } from "@/lib/i18n/config";
import {
  normalizeFrenchHospitalityTypography,
  protectForTranslation,
  restoreProtectedTerms,
} from "@/lib/i18n/brand-glossary";

/**
 * Chrome Built-in Translator API (W3C Web AI / Chrome 138+) minimal typing.
 * Strictly client-side and loaded ONLY inside the authenticated Admin Dashboard.
 */
interface ChromeDownloadProgressEvent extends Event {
  loaded?: number;
  total?: number;
}

interface ChromeDownloadMonitor extends EventTarget {
  addEventListener(
    type: "downloadprogress",
    listener: (e: ChromeDownloadProgressEvent) => void
  ): void;
}

interface ChromeTranslatorInstance {
  translate(input: string): Promise<string>;
  destroy?: () => void;
}

interface ChromeTranslatorStatic {
  availability(opts: {
    sourceLanguage: string;
    targetLanguage: string;
  }): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(opts: {
    sourceLanguage: string;
    targetLanguage: string;
    monitor?: (m: ChromeDownloadMonitor) => void;
  }): Promise<ChromeTranslatorInstance>;
}

declare global {
  interface Window {
    Translator?: ChromeTranslatorStatic;
  }
}

export type LocalTranslatorAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported_browser";

export interface TranslationOutcome {
  ok: boolean;
  text: string;
  engine: "chrome_local" | "cloudflare_ai" | "none";
  error?: string;
}

const translatorCache = new Map<string, Promise<ChromeTranslatorInstance>>();

function pairKey(source: PublicLocale, target: PublicLocale): string {
  return `${source}->${target}`;
}

export function isChromeTranslatorSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.Translator !== "undefined" &&
    typeof window.Translator.availability === "function" &&
    typeof window.Translator.create === "function"
  );
}

/**
 * Checks Chrome Translator API language pack availability for a locale pair.
 */
export async function checkLocalTranslatorAvailability(
  source: PublicLocale,
  target: PublicLocale
): Promise<LocalTranslatorAvailability> {
  if (!isChromeTranslatorSupported()) {
    return "unsupported_browser";
  }
  try {
    const status = await window.Translator!.availability({
      sourceLanguage: source,
      targetLanguage: target,
    });
    return status;
  } catch {
    return "unavailable";
  }
}

/**
 * Downloads (if needed) and initializes the Chrome Translator instance for a
 * language pair, reporting progress percentage (0..100) via `onProgress`.
 */
export async function ensureLocalTranslator(
  source: PublicLocale,
  target: PublicLocale,
  onProgress?: (pct: number) => void
): Promise<ChromeTranslatorInstance> {
  if (!isChromeTranslatorSupported()) {
    throw new Error("Chrome Translator API is not supported in this browser.");
  }
  const key = pairKey(source, target);
  const existing = translatorCache.get(key);
  if (existing) return existing;

  const created = window
    .Translator!.create({
      sourceLanguage: source,
      targetLanguage: target,
      monitor(monitor) {
        monitor.addEventListener("downloadprogress", (ev) => {
          const loaded = typeof ev.loaded === "number" ? ev.loaded : 0;
          const total = typeof ev.total === "number" && ev.total > 0 ? ev.total : 1;
          const pct = Math.max(0, Math.min(100, Math.round((loaded / total) * 100)));
          onProgress?.(pct);
        });
      },
    })
    .catch((err) => {
      translatorCache.delete(key);
      throw err;
    });

  translatorCache.set(key, created);
  return created;
}

/**
 * Translates text between EN and FR while preserving protected brand names
 * (`L'Escale Vanille`, `Vanira Iti`, `Vanira Nui`, `Booking.com`), URLs,
 * phone numbers, emails, and numeric facts.
 *
 * Uses Chrome's on-device Translator API first. Only calls the optional
 * Cloudflare Workers AI fallback endpoint (`/api/admin/translate`) when the
 * browser is unsupported AND `allowCloudflareFallback` is explicitly true.
 */
export async function translateAdminText(params: {
  text: string;
  sourceLocale: PublicLocale;
  targetLocale: PublicLocale;
  onProgress?: (pct: number) => void;
  allowCloudflareFallback?: boolean;
}): Promise<TranslationOutcome> {
  const trimmed = params.text.trim();
  if (!trimmed || params.sourceLocale === params.targetLocale) {
    return { ok: true, text: params.text, engine: "none" };
  }

  const { masked, tokens } = protectForTranslation(params.text);

  if (isChromeTranslatorSupported()) {
    try {
      const translator = await ensureLocalTranslator(
        params.sourceLocale,
        params.targetLocale,
        params.onProgress
      );
      const rawTranslated = await translator.translate(masked);
      let restored = restoreProtectedTerms(rawTranslated, tokens);
      if (params.targetLocale === "fr") {
        restored = normalizeFrenchHospitalityTypography(restored);
      }
      return { ok: true, text: restored, engine: "chrome_local" };
    } catch (err) {
      return {
        ok: false,
        text: params.text,
        engine: "chrome_local",
        error:
          err instanceof Error
            ? err.message
            : "Local Chrome translation failed. You can retry or edit manually.",
      };
    }
  }

  if (params.allowCloudflareFallback) {
    try {
      const res = await fetch("/api/admin/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: masked,
          sourceLocale: params.sourceLocale,
          targetLocale: params.targetLocale,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        translatedText?: string;
        error?: string;
      };
      if (!res.ok || !json.translatedText) {
        return {
          ok: false,
          text: params.text,
          engine: "cloudflare_ai",
          error:
            json.error ??
            "Optional Cloudflare AI translation is not enabled on this environment.",
        };
      }
      let restored = restoreProtectedTerms(json.translatedText, tokens);
      if (params.targetLocale === "fr") {
        restored = normalizeFrenchHospitalityTypography(restored);
      }
      return { ok: true, text: restored, engine: "cloudflare_ai" };
    } catch (err) {
      return {
        ok: false,
        text: params.text,
        engine: "cloudflare_ai",
        error:
          err instanceof Error
            ? err.message
            : "Cloudflare translation request failed.",
      };
    }
  }

  return {
    ok: false,
    text: params.text,
    engine: "none",
    error:
      "Browser does not support the Chrome Translator API. Edit translations manually or use Chrome 138+.",
  };
}

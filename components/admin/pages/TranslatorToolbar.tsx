"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Languages,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { PublicLocale } from "@/lib/i18n/config";
import {
  checkLocalTranslatorAvailability,
  ensureLocalTranslator,
  type LocalTranslatorAvailability,
} from "@/lib/admin/local-translator";

export function TranslatorToolbar({
  sourceLocale,
  autoTranslate,
  onToggleAutoTranslate,
  translating,
  lastError,
  onTranslateNow,
}: {
  sourceLocale: PublicLocale;
  autoTranslate: boolean;
  onToggleAutoTranslate: (next: boolean) => void;
  translating: boolean;
  lastError: string | null;
  onTranslateNow: (direction: { source: PublicLocale; target: PublicLocale }) => void;
}) {
  const [availability, setAvailability] =
    useState<LocalTranslatorAvailability>("unsupported_browser");
  const [downloading, setDownloading] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [packError, setPackError] = useState<string | null>(null);

  const targetLocale: PublicLocale = sourceLocale === "en" ? "fr" : "en";

  useEffect(() => {
    let active = true;
    void checkLocalTranslatorAvailability("en", "fr").then((status) => {
      if (active) setAvailability(status);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleDownloadPack = async () => {
    setDownloading(true);
    setPackError(null);
    setDownloadPct(0);
    try {
      await ensureLocalTranslator("en", "fr", (pct) => setDownloadPct(pct));
      await ensureLocalTranslator("fr", "en", (pct) => setDownloadPct(pct));
      setAvailability("available");
      setDownloadPct(100);
    } catch (err) {
      setPackError(
        err instanceof Error
          ? err.message
          : "Could not download Chrome EN↔FR language pack."
      );
    } finally {
      setDownloading(false);
    }
  };

  const canRunLocal =
    availability === "available" || availability === "downloadable";

  return (
    <div className="rounded-[5px] border border-[#E6D4B7] bg-[#F8F5EE]/75 px-2.5 py-2 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Languages className="h-3.5 w-3.5 text-[#263E32] shrink-0" aria-hidden="true" />
          <span className="font-semibold text-[#232923]">Local Translator</span>
          {availability === "available" ? (
            <span className="inline-flex items-center gap-1 rounded bg-[#263E32]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#263E32]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Chrome Ready
            </span>
          ) : availability === "downloadable" ? (
            <span className="rounded bg-[#B87D3B]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#6B4214]">
              Pack Available
            </span>
          ) : (
            <span className="rounded bg-white border border-[#E6D4B7] px-1.5 py-0.5 text-[10px] font-medium text-[#62685F]">
              Manual Mode
            </span>
          )}
        </div>

        <label
          className="inline-flex items-center gap-1.5 cursor-pointer select-none"
          title={
            canRunLocal
              ? "Automatically translate unlocked edits into the opposite language"
              : "Requires Chrome 138+ Translator API"
          }
        >
          <input
            type="checkbox"
            checked={autoTranslate && canRunLocal}
            disabled={!canRunLocal}
            onChange={(e) => onToggleAutoTranslate(e.target.checked)}
            className="accent-[#263E32] cursor-pointer disabled:opacity-40"
          />
          <span className="text-[11px] font-medium text-[#232923]">Auto</span>
        </label>
      </div>

      {availability === "downloadable" && !downloading && (
        <button
          type="button"
          onClick={handleDownloadPack}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#263E32]/30 bg-white hover:bg-[#F8F5EE] px-2.5 py-1.5 text-[11px] font-semibold text-[#263E32] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Download Chrome EN ↔ FR Language Pack</span>
        </button>
      )}

      {downloading && (
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-[#62685F]">
            <span className="inline-flex items-center gap-1">
              <Loader2 className="h-3 w-3 animate-spin text-[#263E32]" aria-hidden="true" />
              Downloading language pack…
            </span>
            <span className="tabular-nums font-semibold text-[#232923]">
              {downloadPct ?? 0}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E6D4B7]/60 overflow-hidden">
            <div
              className="h-full bg-[#263E32] transition-all duration-200"
              style={{ width: `${downloadPct ?? 0}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          disabled={translating || !canRunLocal}
          onClick={() =>
            onTranslateNow({ source: sourceLocale, target: targetLocale })
          }
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#263E32] hover:bg-[#1C2F26] disabled:opacity-45 px-2.5 py-1.5 text-[11px] font-semibold text-[#F8F5EE] cursor-pointer"
        >
          {translating ? (
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
          ) : (
            <Languages className="h-3 w-3" aria-hidden="true" />
          )}
          <span translate="no" className="notranslate">
            {translating
              ? "Translating…"
              : `Translate Section (${sourceLocale.toUpperCase()} → ${targetLocale.toUpperCase()})`}
          </span>
        </button>

        {lastError && (
          <button
            type="button"
            disabled={translating}
            onClick={() =>
              onTranslateNow({ source: sourceLocale, target: targetLocale })
            }
            className="inline-flex items-center gap-1 rounded-[4px] border border-[#9E3A2A]/35 bg-white px-2 py-1.5 text-[11px] font-semibold text-[#9E3A2A] hover:bg-[#9E3A2A]/5 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
      </div>

      {(packError || lastError) && (
        <div className="flex items-start gap-1.5 rounded-[4px] border border-[#9E3A2A]/30 bg-[#9E3A2A]/5 px-2 py-1.5 text-[10px] text-[#7A2A1E]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{packError || lastError}</span>
        </div>
      )}

      {availability === "unsupported_browser" && (
        <p className="text-[10px] leading-snug text-[#62685F]">
          On-device translation requires Chrome 138+. You can edit English and French fields directly below at any time.
        </p>
      )}
    </div>
  );
}

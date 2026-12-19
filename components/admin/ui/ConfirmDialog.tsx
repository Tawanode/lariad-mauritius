"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="fixed inset-0 bg-[#14231C]/55"
        onClick={() => !busy && onCancel()}
      />
      <div className="relative z-10 w-full max-w-md rounded-[6px] border border-[#E6D4B7] bg-white p-6 shadow-lg space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {tone === "danger" && (
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#9E3A2A]/10 text-[#9E3A2A]">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </div>
            )}
            <div>
              <h2
                id="confirm-dialog-title"
                className="text-base font-semibold text-[#232923]"
              >
                {title}
              </h2>
              <p className="mt-1.5 text-sm text-[#62685F] leading-[1.55]">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close dialog"
            className="rounded p-1 text-[#62685F] hover:bg-[#F8F5EE] hover:text-[#232923] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-[4px] border border-[#E6D4B7] bg-white px-4 py-2 text-xs font-semibold text-[#232923] hover:bg-[#F8F5EE] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`rounded-[4px] px-4 py-2 text-xs font-semibold text-[#F8F5EE] transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 ${
              tone === "danger"
                ? "bg-[#9E3A2A] hover:bg-[#822E21] focus-visible:ring-[#9E3A2A]"
                : "bg-[#263E32] hover:bg-[#1C2E25] focus-visible:ring-[#263E32]"
            }`}
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

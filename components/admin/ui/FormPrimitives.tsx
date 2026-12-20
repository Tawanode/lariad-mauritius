"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Lock, Search } from "lucide-react";

export function FormSection({
  title,
  description,
  children,
  actions,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="rounded-[6px] border border-[#E6D4B7] bg-white p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-[#F8F5EE]">
        <div>
          <h2 className="text-sm sm:text-base font-semibold text-[#232923]">
            {title}
          </h2>
          {description && (
            <p className="mt-0.5 text-xs text-[#62685F] leading-[1.5]">
              {description}
            </p>
          )}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-semibold text-[#232923]"
      >
        {label}
        {required && <span className="ml-0.5 text-[#9E3A2A]">*</span>}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-[#9E3A2A]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-[#62685F] leading-[1.45]">{hint}</p>
      ) : null}
    </div>
  );
}

export const adminInputClass =
  "w-full h-10 rounded-[4px] border border-[#D8CBB3] bg-white px-3 text-sm text-[#232923] placeholder:text-[#62685F]/60 focus:border-[#263E32] focus:outline-none focus:ring-2 focus:ring-[#263E32]/15 disabled:bg-[#F8F5EE] disabled:text-[#62685F]";

export const adminTextareaClass =
  "w-full rounded-[4px] border border-[#D8CBB3] bg-white px-3 py-2.5 text-sm text-[#232923] placeholder:text-[#62685F]/60 focus:border-[#263E32] focus:outline-none focus:ring-2 focus:ring-[#263E32]/15 disabled:bg-[#F8F5EE] disabled:text-[#62685F]";

export const adminSelectClass =
  "w-full h-10 rounded-[4px] border border-[#D8CBB3] bg-white px-3 text-sm text-[#232923] focus:border-[#263E32] focus:outline-none focus:ring-2 focus:ring-[#263E32]/15 disabled:bg-[#F8F5EE] disabled:text-[#62685F]";

export const adminPrimaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-[4px] bg-[#263E32] px-4 py-2 text-xs font-semibold text-[#F8F5EE] hover:bg-[#1C2E25] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-1";

export const adminSecondaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#D8CBB3] bg-white px-3.5 py-2 text-xs font-semibold text-[#232923] hover:bg-[#F8F5EE] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] focus-visible:ring-offset-1";

export const adminDangerBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-[4px] border border-[#9E3A2A]/35 bg-white px-3.5 py-2 text-xs font-semibold text-[#9E3A2A] hover:bg-[#9E3A2A]/[0.06] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E3A2A]";

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-[6px] border border-[#9E3A2A]/35 bg-[#9E3A2A]/[0.06] px-4 py-3 text-sm text-[#6F2217]"
    >
      <div className="flex items-start gap-2">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-semibold underline hover:no-underline cursor-pointer shrink-0"
        >
          Try again
        </button>
      )}
    </div>
  );
}

export function PermissionDenied({
  title = "Access restricted",
  description = "Your current administrator role or property assignment does not allow viewing or modifying this resource.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="rounded-[6px] border border-[#E6D4B7] bg-white p-8 text-center space-y-2">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#F8F5EE] text-[#263E32]">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-[#232923]">{title}</h2>
      <p className="mx-auto max-w-md text-sm text-[#62685F]">{description}</p>
    </div>
  );
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: ReadonlyArray<{ id: T; label: string; count?: number; dot?: boolean }>;
  active: T;
  onChange: (id: T) => void;
}) {
  return (
    <div
      role="tablist"
      className="flex gap-1 overflow-x-auto border-b border-[#E6D4B7] pb-px"
    >
      {tabs.map((tab) => {
        const isSelected = active === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(tab.id)}
            className={`relative inline-flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32] rounded-t-[4px] ${
              isSelected
                ? "text-[#263E32] bg-white border border-b-white border-[#E6D4B7] -mb-px"
                : "text-[#62685F] hover:text-[#232923] hover:bg-white/60 border border-transparent"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span className="rounded bg-[#F8F5EE] px-1.5 py-0.5 text-[10px] text-[#62685F]">
                {tab.count}
              </span>
            )}
            {tab.dot && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#B87D3B]"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  ariaLabel = "Search",
  debounceMs = 180,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  debounceMs?: number;
}) {
  const [localValue, setLocalValue] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    setLocalValue(value);
  }
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleInput = (next: string) => {
    setLocalValue(next);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (next === "" || debounceMs <= 0) {
      onChangeRef.current(next);
      return;
    }
    timerRef.current = setTimeout(() => {
      onChangeRef.current(next);
    }, debounceMs);
  };

  return (
    <div className="relative flex-1 min-w-[200px]">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#62685F]"
        aria-hidden="true"
      />
      <input
        type="search"
        value={localValue}
        onChange={(e) => handleInput(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`${adminInputClass} pl-9`}
      />
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-3">
      <p className="text-xs text-[#62685F]">
        Page <span className="font-semibold text-[#232923]">{page}</span> of{" "}
        <span className="font-semibold text-[#232923]">{totalPages}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          className={adminSecondaryBtnClass}
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          className={adminSecondaryBtnClass}
        >
          <span>Next</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-14 w-full animate-pulse rounded-[6px] bg-[#E6D4B7]/35"
        />
      ))}
    </div>
  );
}

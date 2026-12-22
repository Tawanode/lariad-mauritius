"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LOCALE_COOKIE_NAME,
  getLocaleFromPathname,
  localizeHref,
  type PublicLocale,
} from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { trackGaEvent } from "@/components/analytics/GoogleAnalytics";
import { sanitizePagePath } from "@/lib/analytics/ga4";

interface LanguageSwitcherProps {
  isLight: boolean;
  compact?: boolean;
  onSelect?: () => void;
  className?: string;
}

function persistLocaleCookie(locale: PublicLocale) {
  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Non-blocking in restricted cookie environments
  }
}

export function LanguageSwitcher({
  isLight,
  compact = false,
  onSelect,
  className,
}: LanguageSwitcherProps) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const activeLocale = getLocaleFromPathname(pathname);

  const query = searchParams?.toString() ?? "";
  const hash =
    typeof window !== "undefined" && window.location.hash
      ? window.location.hash
      : "";
  const fullPath = `${pathname}${query ? `?${query}` : ""}${hash}`;

  const enHref = localizeHref(fullPath, "en");
  const frHref = localizeHref(fullPath, "fr");

  const options: Array<{ code: PublicLocale; label: string; href: string; aria: string }> = [
    { code: "en", label: "EN", href: enHref, aria: "English" },
    { code: "fr", label: "FR", href: frHref, aria: "Français" },
  ];

  return (
    <div
      role="group"
      translate="no"
      aria-label={activeLocale === "fr" ? "Changer de langue" : "Switch language"}
      className={cn(
        "notranslate inline-flex items-center rounded-[3px] border p-0.5 font-button text-[11px] font-semibold tracking-[0.08em] shrink-0",
        isLight
          ? "border-[#263E32]/25 bg-[#F8F5EE]"
          : "border-[#E6D4B7]/35 bg-[#14231C]/40",
        compact && "justify-center",
        className
      )}
    >
      {options.map((opt) => {
        const isActive = opt.code === activeLocale;
        return (
          <Link
            key={opt.code}
            href={opt.href}
            hrefLang={opt.code}
            lang={opt.code}
            translate="no"
            aria-label={opt.aria}
            aria-current={isActive ? "true" : undefined}
            prefetch={false}
            onClick={() => {
              if (opt.code !== activeLocale) {
                trackGaEvent("language_switch", {
                  language: opt.code,
                  from_language: activeLocale,
                  to_language: opt.code,
                  page_path: sanitizePagePath(pathname),
                });
              }
              persistLocaleCookie(opt.code);
              onSelect?.();
            }}
            className={cn(
              "notranslate px-2 py-1 rounded-[2px] leading-none transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2",
              isLight
                ? isActive
                  ? "bg-[#263E32] text-[#F8F5EE] focus-visible:ring-[#263E32]/70"
                  : "text-[#263E32]/70 hover:text-[#263E32] hover:bg-[#263E32]/8 focus-visible:ring-[#263E32]/70"
                : isActive
                  ? "bg-[#E6D4B7] text-[#14231C] focus-visible:ring-[#E6D4B7]/70"
                  : "text-[#F8F5EE]/75 hover:text-[#F8F5EE] hover:bg-[#F8F5EE]/10 focus-visible:ring-[#E6D4B7]/70"
            )}
          >
            {opt.label}
          </Link>
        );
      })}
    </div>
  );
}

"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getLocaleFromPathname } from "@/lib/i18n/config";

/**
 * Keeps `<html lang="en|fr">` synchronized during client-side Next.js
 * navigations between English and `/fr` routes without calling `headers()`
 * in the root layout (which would disable static generation & ISR).
 */
export function LocaleHtmlLangSync() {
  const pathname = usePathname();

  useEffect(() => {
    const nextLang = getLocaleFromPathname(pathname);
    if (document.documentElement.lang !== nextLang) {
      document.documentElement.lang = nextLang;
    }
  }, [pathname]);

  return null;
}

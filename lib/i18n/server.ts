import "server-only";

import { headers } from "next/headers";
import {
  LOCALE_HEADER_NAME,
  normalizePublicLocale,
  type PublicLocale,
} from "./config";

/**
 * Reads the active request locale set by `proxy.ts` (`x-locale` header).
 * Used by root `app/layout.tsx` to render `<html lang="en">` or `<html lang="fr">`
 * with zero hydration mismatch and zero language flash.
 */
export async function getRequestLocale(): Promise<PublicLocale> {
  try {
    const h = await headers();
    return normalizePublicLocale(h.get(LOCALE_HEADER_NAME));
  } catch {
    return "en";
  }
}

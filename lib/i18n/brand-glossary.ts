import type { PublicLocale } from "./config";

/**
 * Protected brand names, geographic proper nouns, host names, and factual
 * patterns that MUST NEVER be altered by machine translation.
 */
export const PROTECTED_BRAND_TERMS: readonly string[] = [
  "L'Escale Vanille",
  "L’Escale Vanille",
  "Vanira Iti",
  "Vanira Nui",
  "Booking.com",
  "Smoobu",
  "WhatsApp",
  "Tahiti-Faa'a",
  "Tahiti-Faa’a",
  "Fa'a'ā",
  "Fa’a’ā",
  "Papeete",
  "Aroa Aline",
  "Francky",
  "Tevahine",
];

// Matches URLs, email addresses, international phone numbers, and protected brand terms.
const FACTUAL_PATTERNS = [
  /https?:\/\/[^\s)>"']+/gi,
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  /\+\d{2,3}(?:[\s.-]?\d{2,4}){2,5}/g,
  /\b\d+(?:[.,]\d+)?\s?\/\s?\d+\b/g,
];

export interface ProtectedTranslationPayload {
  masked: string;
  tokens: Array<{ token: string; original: string }>;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Replaces protected brand terms, URLs, emails, phone numbers, and ratings
 * with deterministic opaque placeholders prior to machine translation.
 */
export function protectForTranslation(input: string): ProtectedTranslationPayload {
  if (!input) return { masked: "", tokens: [] };

  const tokens: Array<{ token: string; original: string }> = [];
  let masked = input;

  const replaceMatch = (match: string): string => {
    const token = `LVTOK${tokens.length}X`;
    tokens.push({ token, original: match });
    return token;
  };

  for (const pattern of FACTUAL_PATTERNS) {
    masked = masked.replace(pattern, (m) => replaceMatch(m));
  }

  // Sort longest-first so "Tahiti-Faa'a" matches before "Fa'a'ā"
  const sortedTerms = [...PROTECTED_BRAND_TERMS].sort(
    (a, b) => b.length - a.length
  );
  for (const term of sortedTerms) {
    const rx = new RegExp(escapeRegex(term), "gi");
    masked = masked.replace(rx, (m) => {
      // Preserve canonical casing for brand names
      const canonical =
        term.toLowerCase() === "l'escale vanille" || term.toLowerCase() === "l’escale vanille"
          ? "L'Escale Vanille"
          : term.toLowerCase() === "vanira iti"
            ? "Vanira Iti"
            : term.toLowerCase() === "vanira nui"
              ? "Vanira Nui"
              : term.toLowerCase() === "booking.com"
                ? "Booking.com"
                : m;
      return replaceMatch(canonical);
    });
  }

  return { masked, tokens };
}

/**
 * Restores all protected placeholders verbatim after machine translation.
 */
export function restoreProtectedTerms(
  translated: string,
  tokens: ReadonlyArray<{ token: string; original: string }>
): string {
  let out = translated;
  for (const { token, original } of tokens) {
    // Allow minor case/spacing mutations introduced by neural translators
    const rx = new RegExp(escapeRegex(token), "gi");
    out = out.replace(rx, original);
  }
  return out;
}

/**
 * Applies professional French hospitality typography rules:
 * - Ensures a narrow/non-breaking space (`\u00A0`) before `?`, `!`, `;`, and `:`
 *   (without touching times like `14:00` or URLs like `https://`).
 * - Collapses accidental double spaces.
 */
export function normalizeFrenchHospitalityTypography(text: string): string {
  if (!text) return "";
  // Temporarily shield URLs and HH:MM timestamps
  const shields: string[] = [];
  let working = text.replace(
    /https?:\/\/[^\s)>"']+|\b\d{1,2}:\d{2}\b/gi,
    (m) => {
      const key = `LVSHIELD${shields.length}X`;
      shields.push(m);
      return key;
    }
  );

  // Add non-breaking space before French double punctuation (?, !, ;, :)
  working = working.replace(/\s*([?!;:])/g, "\u00A0$1");
  // Clean multiple spaces (preserving newlines)
  working = working.replace(/ {2,}/g, " ").trim();

  for (let i = 0; i < shields.length; i += 1) {
    working = working.replace(`LVSHIELD${i}X`, shields[i]);
  }
  return working;
}

/**
 * Formats numbers using locale-appropriate grouping and decimal separators
 * (`8.2` in EN vs `8,2` in FR).
 */
export function formatLocalizedNumber(
  value: number,
  locale: PublicLocale,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", options).format(
    value
  );
}

/**
 * Formats currencies cleanly for English and French guests (e.g., XPF / EUR / USD).
 */
export function formatLocalizedCurrency(
  amount: number,
  currency: string,
  locale: PublicLocale
): string {
  return new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency.toUpperCase() === "XPF" ? 0 : 2,
  }).format(amount);
}

/**
 * Formats ISO or Date values into human-readable localized dates.
 */
export function formatLocalizedDate(
  date: Date | string,
  locale: PublicLocale,
  options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "long",
    day: "numeric",
  }
): string {
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return String(date);
  return new Intl.DateTimeFormat(
    locale === "fr" ? "fr-FR" : "en-US",
    options
  ).format(parsed);
}

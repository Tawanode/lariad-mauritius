import { Fragment, type ReactNode } from "react";

/**
 * Official brand and accommodation proper nouns that must never be altered
 * by automatic browser translation (e.g. Chrome Translate / Google Translate).
 */
export const PROTECTED_BRAND_NAMES = [
  "L'Escale Vanille",
  "Vanira Iti",
  "Vanira Nui",
  "Booking.com",
] as const;

const PROTECTED_BRAND_PATTERN =
  /(L['’]Escale Vanille|Vanira Iti|Vanira Nui|Booking\.com)/g;

/**
 * Wraps a protected brand or accommodation name with both standard HTML
 * `translate="no"` and `className="notranslate"`.
 */
export function BrandName({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      translate="no"
      className={className ? `notranslate ${className}` : "notranslate"}
    >
      {children}
    </span>
  );
}

/**
 * Splits arbitrary text (including CMS paragraphs, headings, descriptions,
 * card titles, captions, and FAQs) and wraps ONLY the protected brand and
 * accommodation names with `translate="no" className="notranslate"`.
 * All surrounding text remains freely translatable.
 */
export function protectBrandNames(text: string | null | undefined): ReactNode {
  if (!text) return text ?? "";
  if (!PROTECTED_BRAND_PATTERN.test(text)) {
    return text;
  }
  PROTECTED_BRAND_PATTERN.lastIndex = 0;

  const parts = text.split(PROTECTED_BRAND_PATTERN);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span key={`${idx}-${part}`} translate="no" className="notranslate">
          {part}
        </span>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

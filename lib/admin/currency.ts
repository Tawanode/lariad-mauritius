/**
 * Pure Web/Node-compatible currency formatting & conversion utility for the
 * L'Escale Vanille admin display layer. Zero `@/` aliases so `node --test`
 * imports directly.
 *
 * Conversion is strictly display-only; stored records, CSV exports, editable
 * inputs, and Smoobu payloads always remain in their original currencies.
 */

export type AdminDisplayCurrency = "XPF" | "USD";

export const ADMIN_CURRENCY_COOKIE = "lv_admin_currency";

/**
 * Official fixed parity between EUR and XPF (Banque de France / IEOM).
 */
export const FIXED_EUR_TO_XPF = 119.33174;

export interface AdminExchangeRates {
  base: "EUR";
  eurToUsd: number;
  eurToXpf: number;
  xpfToUsd: number;
  asOfDate: string;
  fetchedAt: string;
  source: string;
}

export interface FormattedAdminMoney {
  display: string;
  isApproximate: boolean;
  originalDisplay: string | null;
  tooltip: string | null;
  conversionUnavailable: boolean;
}

export function parseAdminCurrency(value?: string | null): AdminDisplayCurrency {
  if (!value) return "XPF";
  const norm = value.trim().toUpperCase();
  if (norm === "USD") return "USD";
  return "XPF";
}

function formatNumber(
  amount: number,
  locale: "en" | "fr",
  minDecimals: number,
  maxDecimals: number
): string {
  const intlLocale = locale === "fr" ? "fr-FR" : "en-US";
  return amount.toLocaleString(intlLocale, {
    minimumFractionDigits: minDecimals,
    maximumFractionDigits: maxDecimals,
  });
}

function formatOriginalAmount(
  amount: number,
  sourceCurrency: string,
  locale: "en" | "fr"
): string {
  const cur = sourceCurrency.trim().toUpperCase();
  if (cur === "USD") {
    return `$${formatNumber(amount, locale, 2, 2)}`;
  }
  if (cur === "XPF") {
    const hasFraction = Math.abs(amount - Math.round(amount)) > 1e-6;
    return `${formatNumber(amount, locale, 0, hasFraction ? 2 : 0)} XPF`;
  }
  const formatted = formatNumber(amount, locale, 0, 2);
  return cur ? `${formatted} ${cur}` : formatted;
}

export function formatAdminMoney(
  amount: number | null | undefined,
  sourceCurrency: string | null | undefined,
  displayCurrency: AdminDisplayCurrency,
  rates: AdminExchangeRates | null,
  locale: "en" | "fr" = "en"
): FormattedAdminMoney {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return {
      display: "—",
      isApproximate: false,
      originalDisplay: null,
      tooltip: null,
      conversionUnavailable: false,
    };
  }

  const cur = (sourceCurrency ?? "XPF").trim().toUpperCase() || "XPF";
  const originalDisplay = formatOriginalAmount(amount, cur, locale);

  // Default XPF view or matching source currency always shows exact original amount.
  if (displayCurrency === "XPF" || cur === displayCurrency) {
    return {
      display: originalDisplay,
      isApproximate: false,
      originalDisplay: null,
      tooltip: null,
      conversionUnavailable: false,
    };
  }

  // Converting to USD: only support verified XPF and EUR via EUR cross-rate.
  if (displayCurrency === "USD" && (cur === "XPF" || cur === "EUR")) {
    const hasValidRates =
      rates !== null &&
      Number.isFinite(rates.eurToUsd) &&
      rates.eurToUsd > 0 &&
      Number.isFinite(rates.xpfToUsd) &&
      rates.xpfToUsd > 0;

    if (!hasValidRates) {
      return {
        display: originalDisplay,
        isApproximate: false,
        originalDisplay: null,
        tooltip:
          locale === "fr"
            ? "Taux de change indisponible — montant d'origine affiché."
            : "Exchange rate unavailable — showing original currency amount.",
        conversionUnavailable: true,
      };
    }

    const rate = cur === "XPF" ? rates.xpfToUsd : rates.eurToUsd;
    const converted = amount * rate;
    const formattedUsd = `$${formatNumber(converted, locale, 2, 2)}`;

    if (amount === 0) {
      return {
        display: formattedUsd,
        isApproximate: false,
        originalDisplay,
        tooltip:
          locale === "fr"
            ? `Original : ${originalDisplay}`
            : `Original: ${originalDisplay}`,
        conversionUnavailable: false,
      };
    }

    const rateLabel =
      cur === "XPF"
        ? `1 USD ≈ ${(1 / rates.xpfToUsd).toFixed(2)} XPF`
        : `1 EUR ≈ ${rates.eurToUsd.toFixed(4)} USD`;
    const tooltip =
      locale === "fr"
        ? `Conversion approximative — Original : ${originalDisplay} (${rateLabel}, source : ${rates.source}, date : ${rates.asOfDate})`
        : `Approximate conversion — Original: ${originalDisplay} (${rateLabel}, source: ${rates.source}, as of ${rates.asOfDate})`;

    return {
      display: `≈ ${formattedUsd}`,
      isApproximate: true,
      originalDisplay,
      tooltip,
      conversionUnavailable: false,
    };
  }

  // Unsupported source currency: keep original value without inventing a rate.
  return {
    display: originalDisplay,
    isApproximate: false,
    originalDisplay: null,
    tooltip:
      locale === "fr"
        ? `Conversion USD indisponible pour ${cur} — montant d'origine affiché.`
        : `USD conversion unavailable for ${cur} — showing original currency amount.`,
    conversionUnavailable: true,
  };
}

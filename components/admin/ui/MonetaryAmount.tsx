"use client";

import { useAdminCurrency } from "@/components/admin/AdminCurrencyProvider";
import { useAdminLocale } from "@/components/admin/AdminLocaleProvider";
import { formatAdminMoney } from "@/lib/admin/currency";

interface MonetaryAmountProps {
  amount: number | null | undefined;
  currency: string | null | undefined;
  showOriginalInline?: boolean;
  className?: string;
}

export function MonetaryAmount({
  amount,
  currency,
  showOriginalInline = false,
  className = "",
}: MonetaryAmountProps) {
  const { currency: displayCurrency, rates } = useAdminCurrency();
  const { locale, t } = useAdminLocale();

  const formatted = formatAdminMoney(
    amount,
    currency,
    displayCurrency,
    rates,
    locale
  );

  return (
    <span
      title={formatted.tooltip ?? undefined}
      className={`tabular-nums ${className}`}
    >
      <span>{formatted.display}</span>
      {formatted.isApproximate && showOriginalInline && formatted.originalDisplay ? (
        <span className="ml-1.5 text-[10px] font-normal text-[#62685F] whitespace-nowrap">
          ({t.currency.approxShort} · {formatted.originalDisplay})
        </span>
      ) : null}
    </span>
  );
}

export function CurrencyRateFootnote() {
  const { currency, rates, ratesLoading, ratesError } = useAdminCurrency();
  const { t } = useAdminLocale();

  if (currency !== "USD") return null;

  if (ratesLoading && !rates) {
    return (
      <p className="text-[10px] text-[#62685F]">Loading exchange rate…</p>
    );
  }

  if (!rates || ratesError) {
    return (
      <p className="text-[10px] text-[#6B4214]">{t.currency.rateUnavailable}</p>
    );
  }

  const impliedXpfPerUsd = (1 / rates.xpfToUsd).toFixed(2);
  return (
    <p className="text-[10px] text-[#62685F]">
      {t.currency.approxUsdNotice} · 1 USD ≈ {impliedXpfPerUsd} XPF ·{" "}
      {t.currency.rateAsOf} {rates.asOfDate}
    </p>
  );
}

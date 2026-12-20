"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ADMIN_CURRENCY_COOKIE,
  type AdminDisplayCurrency,
  type AdminExchangeRates,
} from "@/lib/admin/currency";

const SESSION_CACHE_KEY = "lv_admin_fx_rates_v1";
const SESSION_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

interface AdminCurrencyContextValue {
  currency: AdminDisplayCurrency;
  setCurrency: (next: AdminDisplayCurrency) => void;
  rates: AdminExchangeRates | null;
  ratesLoading: boolean;
  ratesError: boolean;
}

const AdminCurrencyContext = createContext<AdminCurrencyContextValue | null>(null);

function readSessionRates(): AdminExchangeRates | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      rates?: AdminExchangeRates;
      savedAt?: number;
    };
    if (
      parsed?.rates &&
      typeof parsed.savedAt === "number" &&
      Date.now() - parsed.savedAt < SESSION_CACHE_TTL_MS
    ) {
      return parsed.rates;
    }
    return null;
  } catch {
    return null;
  }
}

function writeSessionRates(rates: AdminExchangeRates): void {
  try {
    window.sessionStorage.setItem(
      SESSION_CACHE_KEY,
      JSON.stringify({ rates, savedAt: Date.now() })
    );
  } catch {
    // Ignore storage quota/access issues.
  }
}

export function AdminCurrencyProvider({
  initialCurrency,
  children,
}: {
  initialCurrency: AdminDisplayCurrency;
  children: React.ReactNode;
}) {
  const [currency, setCurrencyState] = useState<AdminDisplayCurrency>(initialCurrency);
  const [rates, setRates] = useState<AdminExchangeRates | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState(false);
  const fetchedRef = useRef(false);

  const loadRatesIfNeeded = useCallback((signal?: AbortSignal) => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    const cached = readSessionRates();
    if (cached) {
      queueMicrotask(() => {
        if (!signal?.aborted) setRates(cached);
      });
      return;
    }

    queueMicrotask(() => {
      if (!signal?.aborted) {
        setRatesLoading(true);
        setRatesError(false);
      }
    });

    fetch("/api/admin/exchange-rates", {
      signal,
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Rate fetch failed");
        const json = (await res.json()) as {
          ok?: boolean;
          rates?: AdminExchangeRates | null;
        };
        if (signal?.aborted) return;
        if (json.rates) {
          setRates(json.rates);
          writeSessionRates(json.rates);
        } else {
          setRatesError(true);
        }
      })
      .catch((err) => {
        if (!signal?.aborted && err?.name !== "AbortError") {
          setRatesError(true);
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setRatesLoading(false);
        }
      });
  }, []);

  const setCurrency = useCallback(
    (next: AdminDisplayCurrency) => {
      setCurrencyState(next);
      try {
        document.cookie = `${ADMIN_CURRENCY_COOKIE}=${next}; Path=/admin; SameSite=Lax; Max-Age=31536000`;
        window.localStorage.setItem(ADMIN_CURRENCY_COOKIE, next);
      } catch {
        // Ignore storage restrictions.
      }
      if (next === "USD") {
        loadRatesIfNeeded();
      }
    },
    [loadRatesIfNeeded]
  );

  useEffect(() => {
    if (initialCurrency !== "USD") return;
    const controller = new AbortController();
    loadRatesIfNeeded(controller.signal);
    return () => {
      controller.abort();
      if (!rates) fetchedRef.current = false;
    };
  }, [initialCurrency, loadRatesIfNeeded, rates]);

  const value = useMemo<AdminCurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      rates,
      ratesLoading,
      ratesError,
    }),
    [currency, setCurrency, rates, ratesLoading, ratesError]
  );

  return (
    <AdminCurrencyContext.Provider value={value}>
      {children}
    </AdminCurrencyContext.Provider>
  );
}

export function useAdminCurrency(): AdminCurrencyContextValue {
  const ctx = useContext(AdminCurrencyContext);
  if (!ctx) {
    throw new Error("useAdminCurrency must be used within AdminCurrencyProvider");
  }
  return ctx;
}

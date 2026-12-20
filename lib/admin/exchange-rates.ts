import "server-only";

import { FIXED_EUR_TO_XPF, type AdminExchangeRates } from "./currency";
import { isPlaceholderValue } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const SETTINGS_KEY = "admin_fx_rates";
const MEMORY_TTL_MS = 60 * 60 * 1000; // 1 hour per Worker isolate
const DB_REFRESH_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours daily refresh
const FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest?base=EUR&symbols=USD";

let memoryCache: { rates: AdminExchangeRates; expiresAt: number } | null = null;

function isValidRates(value: unknown): value is AdminExchangeRates {
  if (!value || typeof value !== "object") return false;
  const r = value as Record<string, unknown>;
  return (
    r.base === "EUR" &&
    typeof r.eurToUsd === "number" &&
    Number.isFinite(r.eurToUsd) &&
    r.eurToUsd > 0 &&
    typeof r.xpfToUsd === "number" &&
    Number.isFinite(r.xpfToUsd) &&
    r.xpfToUsd > 0 &&
    typeof r.asOfDate === "string" &&
    typeof r.fetchedAt === "string"
  );
}

async function getSettingsClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  if (secretKey && !isPlaceholderValue(secretKey)) {
    return createSupabaseAdminClient();
  }
  return createSupabaseServerClient();
}

async function readCachedRatesFromDb(): Promise<AdminExchangeRates | null> {
  try {
    const supabase = await getSettingsClient();
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("setting_key", SETTINGS_KEY)
      .maybeSingle();

    if (data?.value && isValidRates(data.value)) {
      return data.value;
    }
    return null;
  } catch {
    return null;
  }
}

async function writeCachedRatesToDb(rates: AdminExchangeRates): Promise<void> {
  try {
    const supabase = await getSettingsClient();
    await supabase.from("site_settings").upsert(
      {
        setting_key: SETTINGS_KEY,
        is_public: false,
        value: rates,
      },
      { onConflict: "setting_key" }
    );
  } catch {
    // Non-fatal: still return freshly fetched rate in memory.
  }
}

async function fetchLiveEurUsdRate(): Promise<AdminExchangeRates | null> {
  try {
    const res = await fetch(FRANKFURTER_URL, {
      signal: AbortSignal.timeout(5000),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      date?: unknown;
      rates?: { USD?: unknown };
    };
    const eurToUsd =
      typeof json?.rates?.USD === "number" ? json.rates.USD : Number.NaN;
    if (!Number.isFinite(eurToUsd) || eurToUsd <= 0) return null;

    const asOfDate =
      typeof json.date === "string" && json.date.trim()
        ? json.date.trim()
        : new Date().toISOString().slice(0, 10);

    return {
      base: "EUR",
      eurToUsd,
      eurToXpf: FIXED_EUR_TO_XPF,
      xpfToUsd: eurToUsd / FIXED_EUR_TO_XPF,
      asOfDate,
      fetchedAt: new Date().toISOString(),
      source: "ECB via Frankfurter (fixed EUR/XPF parity)",
    };
  } catch {
    return null;
  }
}

/**
 * Returns cached daily XPF/USD cross-rates derived from ECB EUR/USD and the
 * official fixed EUR/XPF parity (1 EUR = 119.33174 XPF).
 * Refreshes from upstream at most once every 24 hours. If upstream fails,
 * returns the last stored rate rather than inventing one.
 */
export async function getAdminExchangeRates(): Promise<AdminExchangeRates | null> {
  const now = Date.now();
  if (memoryCache && memoryCache.expiresAt > now) {
    return memoryCache.rates;
  }

  const dbCached = await readCachedRatesFromDb();
  if (dbCached) {
    const fetchedMs = Date.parse(dbCached.fetchedAt);
    const isFresh = Number.isFinite(fetchedMs) && now - fetchedMs < DB_REFRESH_TTL_MS;
    if (isFresh) {
      memoryCache = {
        rates: dbCached,
        expiresAt: now + MEMORY_TTL_MS,
      };
      return dbCached;
    }
  }

  const fresh = await fetchLiveEurUsdRate();
  if (fresh) {
    memoryCache = {
      rates: fresh,
      expiresAt: now + MEMORY_TTL_MS,
    };
    await writeCachedRatesToDb(fresh);
    return fresh;
  }

  // Fallback to stale cached DB rate if available; never fabricate a rate.
  if (dbCached) {
    memoryCache = {
      rates: dbCached,
      expiresAt: now + 5 * 60 * 1000, // Retry upstream after 5 minutes
    };
    return dbCached;
  }

  return null;
}

import { z } from "zod";
import {
  CANONICAL_PUBLIC_SITE_URL,
  getPublicSiteOrigin,
} from "./public-url";

const urlSchema = z.string().url();

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().optional(),
  NEXT_PUBLIC_ADMIN_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().optional(),
});

function readPublicEnv() {
  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_ADMIN_URL: process.env.NEXT_PUBLIC_ADMIN_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  return parsed.success ? parsed.data : {};
}

/**
 * Returns a validated site URL for `metadataBase` and canonical links.
 * Strictly enforces canonical production origin outside local development.
 */
export function getSiteUrl(): URL {
  const raw = readPublicEnv().NEXT_PUBLIC_SITE_URL?.trim();
  const isDev = process.env.NODE_ENV === "development";
  if (isDev) {
    if (raw && urlSchema.safeParse(raw).success) {
      return new URL(raw);
    }
    return new URL("http://localhost:3000");
  }
  return new URL(
    getPublicSiteOrigin(raw ?? CANONICAL_PUBLIC_SITE_URL, {
      allowLocalDev: false,
    })
  );
}

/**
 * Returns the validated dedicated admin origin when NEXT_PUBLIC_ADMIN_URL is set,
 * falling back to getSiteUrl() for single-host local development.
 */
export function getAdminUrl(): URL {
  const raw = readPublicEnv().NEXT_PUBLIC_ADMIN_URL?.trim();
  if (raw && urlSchema.safeParse(raw).success) {
    return new URL(raw);
  }
  return getSiteUrl();
}

/**
 * Returns lowercase public/admin hostnames (no port) only when both URLs are
 * valid and distinct. Returns nulls in single-host local dev mode.
 */
export function getConfiguredHosts(): {
  publicHost: string | null;
  adminHost: string | null;
} {
  const env = readPublicEnv();
  const rawSite = env.NEXT_PUBLIC_SITE_URL?.trim();
  const rawAdmin = env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (!rawSite || !rawAdmin) {
    return { publicHost: null, adminHost: null };
  }
  if (!urlSchema.safeParse(rawSite).success || !urlSchema.safeParse(rawAdmin).success) {
    return { publicHost: null, adminHost: null };
  }
  const publicHost = new URL(rawSite).hostname.toLowerCase();
  const adminHost = new URL(rawAdmin).hostname.toLowerCase();
  if (!publicHost || !adminHost || publicHost === adminHost) {
    return { publicHost: null, adminHost: null };
  }
  return { publicHost, adminHost };
}

export function isPlaceholderValue(value: string | undefined): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  return (
    trimmed.includes("YOUR_NEW_PROJECT_REF") ||
    trimmed.includes("YOUR_PUBLISHABLE_KEY") ||
    trimmed.includes("YOUR_SECRET_KEY") ||
    trimmed.includes("replace-with-random")
  );
}

/**
 * Returns true only when valid Supabase public configuration is present.
 * Public pages MUST continue working smoothly when this returns false.
 */
export function isSupabaseConfigured(): boolean {
  const env = readPublicEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (isPlaceholderValue(url) || isPlaceholderValue(key)) {
    return false;
  }

  return urlSchema.safeParse(url).success;
}

export function getSupabasePublicEnv(): { url: string; publishableKey: string } {
  const env = readPublicEnv();
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey || !isSupabaseConfigured()) {
    throw new Error(
      "Supabase public environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY."
    );
  }

  return { url, publishableKey };
}

/**
 * Checks whether Smoobu integration credentials exist on the server.
 * Application startup and Phase 1 workflows MUST NOT fail when false.
 */
export function isSupabaseSecretConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  return Boolean(secret && !isPlaceholderValue(secret));
}

export function isSmoobuConfigured(): boolean {
  if (typeof window !== "undefined") return false;
  const apiKey = process.env.SMOOBU_API_KEY?.trim();
  const apiSecret = process.env.SMOOBU_API_SECRET?.trim();
  return Boolean(
    apiKey &&
      apiSecret &&
      !isPlaceholderValue(apiKey) &&
      !isPlaceholderValue(apiSecret)
  );
}

export function getCronSecret(): string | null {
  if (typeof window !== "undefined") return null;
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || isPlaceholderValue(secret) || secret.length < 16) {
    return null;
  }
  return secret;
}

export function getAppEnv(): "development" | "staging" | "production" {
  const explicit = process.env.APP_ENV?.trim().toLowerCase();
  if (explicit === "staging") return "staging";
  if (explicit === "production") return "production";
  if (explicit === "development") return "development";
  return process.env.NODE_ENV === "production" ? "production" : "development";
}

export function isStagingEnv(): boolean {
  return getAppEnv() === "staging";
}

export function getPreviewSecret(): string | null {
  if (typeof window !== "undefined") return null;
  const secret = process.env.PREVIEW_SECRET?.trim();
  if (!secret || isPlaceholderValue(secret) || secret.length < 16) {
    return null;
  }
  return secret;
}

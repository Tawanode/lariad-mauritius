"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  CONSENT_OPEN_EVENT,
  CONSENT_STORAGE_KEY,
  extractLocaleFromPath,
  getDefaultDeniedConsent,
  getGrantedAnalyticsConsent,
  isAnalyticsAllowedHost,
  isAnalyticsAllowedPath,
  parseEntityFromPath,
  resolveGaMeasurementId,
  sanitizeEventParams,
  sanitizePagePath,
  sanitizeReferrer,
  type AnalyticsConsentChoice,
} from "@/lib/analytics/ga4";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    [key: string]: unknown;
  }
}

const SCRIPT_ELEMENT_ID = "lev-ga4-gtag-script";

function readStoredConsent(): AnalyticsConsentChoice | null {
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    return val === "accepted" || val === "rejected" ? val : null;
  } catch {
    return null;
  }
}

function writeStoredConsent(choice: AnalyticsConsentChoice) {
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Non-blocking in restricted storage environments
  }
}

function clearGaCookies() {
  try {
    const cookies = document.cookie.split(";");
    const host = window.location.hostname;
    const parts = host.split(".");
    const domains = ["", host];
    if (parts.length >= 2) {
      domains.push(`.${parts.slice(-2).join(".")}`);
    }
    for (const raw of cookies) {
      const name = raw.split("=")[0]?.trim();
      if (!name || (!name.startsWith("_ga") && name !== "_gid")) continue;
      for (const domain of domains) {
        const domainAttr = domain ? `; domain=${domain}` : "";
        document.cookie = `${name}=; Max-Age=0; path=/${domainAttr}; SameSite=Lax`;
      }
    }
  } catch {
    // Non-blocking
  }
}

function ensureGtagLoaded(measurementId: string) {
  window[`ga-disable-${measurementId}`] = false;
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  if (document.getElementById(SCRIPT_ELEMENT_ID)) {
    window.gtag("consent", "update", getGrantedAnalyticsConsent());
    return;
  }

  const initialCleanPath = sanitizePagePath(window.location.pathname);
  const initialReferrer = sanitizeReferrer(document.referrer);

  window.gtag("consent", "default", getDefaultDeniedConsent());
  window.gtag("consent", "update", getGrantedAnalyticsConsent());
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    send_page_view: false,
    anonymize_ip: true,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_path: initialCleanPath,
    page_location: `${window.location.origin}${initialCleanPath}`,
    ...(initialReferrer ? { page_referrer: initialReferrer } : {}),
  });

  const script = document.createElement("script");
  script.id = SCRIPT_ELEMENT_ID;
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/**
 * Safely dispatches a sanitized GA4 event only when the user has explicitly
 * accepted analytics consent on an allowed public host and path.
 */
export function trackGaEvent(
  eventName: string,
  rawParams: Record<string, unknown> = {}
) {
  if (typeof window === "undefined") return;
  const measurementId = resolveGaMeasurementId(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  );
  if (!measurementId) return;
  if (!isAnalyticsAllowedHost(window.location.hostname)) return;
  if (!isAnalyticsAllowedPath(window.location.pathname)) return;
  if (readStoredConsent() !== "accepted") return;
  if (window[`ga-disable-${measurementId}`] === true) return;
  if (typeof window.gtag !== "function") return;

  const safeParams = sanitizeEventParams(rawParams);
  window.gtag("event", eventName, safeParams);
}

const CONSENT_CHANGE_EVENT = "lev:consent-change";

function subscribeConsent(callback: () => void): () => void {
  window.addEventListener(CONSENT_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CONSENT_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getConsentSnapshot(): AnalyticsConsentChoice | null {
  return readStoredConsent();
}

function getServerConsentSnapshot(): AnalyticsConsentChoice | null {
  return null;
}

function subscribeClientMount(): () => void {
  return () => {};
}

function getClientMountSnapshot(): boolean {
  return true;
}

function getServerMountSnapshot(): boolean {
  return false;
}

export function GoogleAnalytics() {
  const pathname = usePathname() || "/";
  const locale = extractLocaleFromPath(pathname);
  const measurementId = resolveGaMeasurementId(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
  );

  const hydrated = useSyncExternalStore(
    subscribeClientMount,
    getClientMountSnapshot,
    getServerMountSnapshot
  );
  const consent = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getServerConsentSnapshot
  );
  const allowedHost = hydrated
    ? isAnalyticsAllowedHost(window.location.hostname)
    : false;
  const [bannerForcedOpen, setBannerForcedOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const showBanner =
    hydrated &&
    allowedHost &&
    isAnalyticsAllowedPath(pathname) &&
    (bannerForcedOpen || (consent === null && !bannerDismissed));

  const lastTrackedPathRef = useRef<string | null>(null);
  const scrollFiredForPathRef = useRef<string | null>(null);

  // Listen for footer "Cookie Preferences" reopen event
  useEffect(() => {
    const handleOpenPreferences = () => {
      if (isAnalyticsAllowedHost(window.location.hostname)) {
        setBannerDismissed(false);
        setBannerForcedOpen(true);
      }
    };
    window.addEventListener(CONSENT_OPEN_EVENT, handleOpenPreferences);
    return () => {
      window.removeEventListener(CONSENT_OPEN_EVENT, handleOpenPreferences);
    };
  }, []);

  // Enforce consent state changes (load script only after explicit acceptance)
  useEffect(() => {
    if (!hydrated || !measurementId || !allowedHost) return;

    if (consent === "accepted" && isAnalyticsAllowedPath(pathname)) {
      ensureGtagLoaded(measurementId);
    } else if (consent === "rejected") {
      window[`ga-disable-${measurementId}`] = true;
      if (typeof window.gtag === "function") {
        window.gtag("consent", "update", getDefaultDeniedConsent());
      }
      clearGaCookies();
      lastTrackedPathRef.current = null;
      scrollFiredForPathRef.current = null;
    }
  }, [hydrated, consent, measurementId, allowedHost, pathname]);

  // Controlled manual page_view + view_property + view_room tracking (once per path)
  useEffect(() => {
    if (!hydrated || !measurementId || !allowedHost || consent !== "accepted") {
      return;
    }
    if (!isAnalyticsAllowedPath(pathname)) return;

    const cleanPath = sanitizePagePath(pathname);
    if (lastTrackedPathRef.current === cleanPath) return;
    lastTrackedPathRef.current = cleanPath;
    scrollFiredForPathRef.current = null;

    const language = extractLocaleFromPath(cleanPath);
    const pageLocation = `${window.location.origin}${cleanPath}`;
    const pageReferrer = sanitizeReferrer(document.referrer);

    trackGaEvent("page_view", {
      language,
      page_path: cleanPath,
      page_location: pageLocation,
      ...(pageReferrer ? { page_referrer: pageReferrer } : {}),
      page_title: document.title,
    });

    const { propertySlug, roomSlug } = parseEntityFromPath(cleanPath);
    if (propertySlug && roomSlug) {
      trackGaEvent("view_room", {
        language,
        page_path: cleanPath,
        property_slug: propertySlug,
        room_slug: roomSlug,
      });
    } else if (propertySlug) {
      trackGaEvent("view_property", {
        language,
        page_path: cleanPath,
        property_slug: propertySlug,
      });
    }
  }, [hydrated, consent, measurementId, allowedHost, pathname]);

  // 90% scroll depth event (once per page view)
  useEffect(() => {
    if (!hydrated || !measurementId || !allowedHost || consent !== "accepted") {
      return;
    }
    if (!isAnalyticsAllowedPath(pathname)) return;

    const cleanPath = sanitizePagePath(pathname);
    const handleScroll = () => {
      if (scrollFiredForPathRef.current === cleanPath) return;
      const docEl = document.documentElement;
      const maxScroll = docEl.scrollHeight - window.innerHeight;
      if (maxScroll <= 0) return;
      const ratio = window.scrollY / maxScroll;
      if (ratio >= 0.9) {
        scrollFiredForPathRef.current = cleanPath;
        trackGaEvent("scroll", {
          language: extractLocaleFromPath(cleanPath),
          page_path: cleanPath,
          percent_scrolled: 90,
        });
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [hydrated, consent, measurementId, allowedHost, pathname]);

  // Lightweight delegated click listener for public CTAs & contact links
  useEffect(() => {
    if (!hydrated || !measurementId || !allowedHost || consent !== "accepted") {
      return;
    }

    const handleClick = (event: MouseEvent) => {
      if (!isAnalyticsAllowedPath(window.location.pathname)) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor || anchor.hasAttribute("data-ga-skip")) return;

      const rawHref = (anchor.getAttribute("href") ?? "").trim();
      const lowerHref = rawHref.toLowerCase();
      const cleanPath = sanitizePagePath(window.location.pathname);
      const language = extractLocaleFromPath(cleanPath);
      const placement = anchor.closest("header")
        ? "header"
        : anchor.closest("footer")
          ? "footer"
          : anchor.closest("main") || anchor.closest("section")
            ? "content"
            : "floating";

      if (lowerHref.startsWith("tel:")) {
        trackGaEvent("phone_click", {
          language,
          page_path: cleanPath,
          cta_placement: placement,
        });
        return;
      }

      if (lowerHref.startsWith("mailto:")) {
        trackGaEvent("email_click", {
          language,
          page_path: cleanPath,
          cta_placement: placement,
        });
        return;
      }

      if (
        lowerHref.includes("wa.me/") ||
        lowerHref.includes("api.whatsapp.com/")
      ) {
        trackGaEvent("whatsapp_click", {
          language,
          page_path: cleanPath,
          cta_placement: placement,
        });
        return;
      }

      if (
        lowerHref === "/booking" ||
        lowerHref.startsWith("/booking?") ||
        lowerHref === "/fr/booking" ||
        lowerHref.startsWith("/fr/booking?")
      ) {
        const text = (anchor.textContent ?? "").toLowerCase();
        const isAvailability =
          text.includes("availability") || text.includes("disponibilit");
        let roomSlug: string | undefined;
        try {
          const parsed = new URL(rawHref, window.location.origin);
          roomSlug = parsed.searchParams.get("room") ?? undefined;
        } catch {
          roomSlug = undefined;
        }
        trackGaEvent(
          isAvailability ? "check_availability_click" : "book_now_click",
          {
            language,
            page_path: cleanPath,
            cta_placement: placement,
            ...(roomSlug ? { room_slug: roomSlug } : {}),
          }
        );
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [hydrated, consent, measurementId, allowedHost]);

  const handleAccept = () => {
    writeStoredConsent("accepted");
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    setBannerForcedOpen(false);
    setBannerDismissed(true);
  };

  const handleReject = () => {
    writeStoredConsent("rejected");
    window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));
    setBannerForcedOpen(false);
    setBannerDismissed(true);
  };

  if (!hydrated || !allowedHost || !showBanner || !isAnalyticsAllowedPath(pathname)) {
    return null;
  }

  const isFr = locale === "fr";

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label={isFr ? "Préférences de cookies" : "Cookie preferences"}
      className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-50 rounded-[6px] border border-[#263E32]/20 bg-[#F8F5EE] text-[#232923] shadow-[0_18px_48px_-12px_rgba(20,35,28,0.28)] p-5"
    >
      <p className="font-display text-lg text-[#263E32] font-normal mb-1.5">
        {isFr ? "Respect de votre vie privée" : "Your privacy matters"}
      </p>
      <p className="font-button text-xs sm:text-[13px] text-[#62685F] leading-[1.6] mb-4">
        {isFr
          ? "Avec votre accord, nous utilisons Google Analytics (sans publicité) pour mesurer la fréquentation de notre site et améliorer votre expérience. Vous pouvez modifier votre choix à tout moment."
          : "With your consent, we use Google Analytics (without advertising) to understand site visits and improve your experience. You can change your choice at any time."}
      </p>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleReject}
          className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32]/35 bg-transparent hover:bg-[#263E32]/6 px-4 py-2.5 font-button text-[11px] font-semibold uppercase tracking-[0.12em] text-[#263E32] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
        >
          {isFr ? "Refuser" : "Reject"}
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="inline-flex items-center justify-center rounded-[4px] border border-[#263E32] bg-[#263E32] hover:bg-[#1C2F26] px-4 py-2.5 font-button text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F8F5EE] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#263E32]"
        >
          {isFr ? "Accepter" : "Accept"}
        </button>
      </div>
    </div>
  );
}

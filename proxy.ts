import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  isSupabaseConfigured,
  getSupabasePublicEnv,
  isStagingEnv,
  getConfiguredHosts,
} from "@/lib/env";
import {
  evaluateHostAccess,
  isSameOriginAllowed,
  normalizeHostname,
} from "@/lib/host-routing";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/auth/callback",
]);

function applyPrivateHeaders(
  response: NextResponse,
  allowSameOriginFrame = false
) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set(
    "X-Frame-Options",
    allowSameOriginFrame ? "SAMEORIGIN" : "DENY"
  );
  return response;
}

const LEGACY_ROOM_REDIRECTS = new Set([
  "/properties/lescale-vanille/rooms/studio-apartment",
  "/properties/lescale-vanille/rooms/one-bedroom-apartment",
]);

function applyStagingNoIndex(response: NextResponse) {
  if (isStagingEnv()) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

/**
 * Next.js 16 `proxy.ts` — Cloudflare Workers compatible (Web APIs only).
 * Refreshes Supabase SSR auth cookies and guards `/admin/*` routes.
 * Enforces `X-Robots-Tag: noindex, nofollow` across all routes on staging.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hostHeader = request.headers.get("host");
  const reqHost = normalizeHostname(hostHeader || request.nextUrl.hostname);
  const { publicHost, adminHost } = getConfiguredHosts();

  const decision = evaluateHostAccess({
    requestHostname: reqHost,
    pathname,
    publicHost,
    adminHost,
  });

  if (decision.action === "reject_404") {
    return applyPrivateHeaders(new NextResponse("Not Found", { status: 404 }));
  }

  if (decision.action === "redirect") {
    const dest = request.nextUrl.clone();
    dest.pathname = decision.location;
    dest.search = "";
    return applyPrivateHeaders(NextResponse.redirect(dest, decision.status));
  }

  if (decision.action === "redirect_public" && publicHost) {
    return NextResponse.redirect(
      `https://${publicHost}${decision.pathname}${search}`,
      decision.status
    );
  }

  // Enforce same-origin on mutating privileged admin API calls
  if (
    pathname.startsWith("/api/admin/") &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method.toUpperCase())
  ) {
    const originHeader = request.headers.get("origin");
    if (!isSameOriginAllowed(originHeader, hostHeader)) {
      return applyPrivateHeaders(
        NextResponse.json({ ok: false, error: "forbidden_origin" }, { status: 403 })
      );
    }
  }

  if (pathname.startsWith("/api/")) {
    const response = NextResponse.next({ request });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }

  if (LEGACY_ROOM_REDIRECTS.has(pathname)) {
    const destUrl = request.nextUrl.clone();
    destUrl.pathname = "/rooms";
    destUrl.search = "";
    return applyStagingNoIndex(NextResponse.redirect(destUrl, 301));
  }

  const isFrenchPath = pathname === "/fr" || pathname.startsWith("/fr/");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-locale", isFrenchPath ? "fr" : "en");

  if (
    pathname === "/booking" ||
    pathname.startsWith("/booking/") ||
    pathname === "/fr/booking" ||
    pathname.startsWith("/fr/booking/")
  ) {
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store, private");
    return response;
  }

  if (!pathname.startsWith("/admin")) {
    return applyStagingNoIndex(
      NextResponse.next({ request: { headers: requestHeaders } })
    );
  }

  const isPublicAdminRoute = PUBLIC_ADMIN_PATHS.has(pathname);

  // When the new Supabase project is not yet configured, keep login accessible
  // with an honest notice and redirect protected admin paths safely to login.
  if (!isSupabaseConfigured()) {
    if (isPublicAdminRoute) {
      return applyPrivateHeaders(NextResponse.next({ request }));
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.search = "?reason=not_configured";
    return applyPrivateHeaders(NextResponse.redirect(loginUrl));
  }

  let response = NextResponse.next({ request });
  const { url, publishableKey } = getSupabasePublicEnv();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  const hasValidSession = !claimsError && Boolean(claimsData?.claims?.sub);

  if (!hasValidSession && !isPublicAdminRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return applyPrivateHeaders(NextResponse.redirect(loginUrl));
  }

  const isEmbeddedPreviewFrame = /^\/admin\/pages\/[^/]+\/preview-frame\/?$/.test(
    pathname
  );
  return applyPrivateHeaders(response, isEmbeddedPreviewFrame);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icons/|images/).*)"],
};

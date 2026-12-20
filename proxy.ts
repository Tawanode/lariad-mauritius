import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isSupabaseConfigured, getSupabasePublicEnv, isStagingEnv } from "@/lib/env";

const PUBLIC_ADMIN_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/auth/callback",
]);

function applyPrivateHeaders(response: NextResponse) {
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("X-Frame-Options", "DENY");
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

  if (!pathname.startsWith("/admin")) {
    return applyStagingNoIndex(NextResponse.next({ request }));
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isPublicAdminRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/admin/login";
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return applyPrivateHeaders(NextResponse.redirect(loginUrl));
  }

  return applyPrivateHeaders(response);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};

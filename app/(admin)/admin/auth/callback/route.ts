import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeAdminNextPath } from "@/lib/auth/roles";

/**
 * Handles Supabase Auth PKCE callback for password recovery and admin invite flows.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextPath = sanitizeAdminNextPath(searchParams.get("next"));

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(
      new URL("/admin/login?reason=not_configured", origin)
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL("/admin/login?reason=invalid_link", origin)
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      new URL("/admin/login?reason=invalid_link", origin)
    );
  }

  return NextResponse.redirect(new URL(nextPath, origin));
}

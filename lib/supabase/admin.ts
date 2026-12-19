import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv, isPlaceholderValue } from "@/lib/env";

/**
 * Privileged Supabase client using `SUPABASE_SECRET_KEY`.
 *
 * SECURITY RULE:
 * - Bypasses Row Level Security — NEVER import from client components.
 * - Strictly reserved for server-side webhooks, scheduled reconciliation,
 *   audit log writes when needed, and one-time admin bootstrap operations.
 * - Never use for ordinary admin CRUD where authenticated RLS applies.
 */
export function createSupabaseAdminClient() {
  const { url } = getSupabasePublicEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!secretKey || isPlaceholderValue(secretKey)) {
    throw new Error(
      "SUPABASE_SECRET_KEY is not configured. Refusing to initialize privileged Supabase client."
    );
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

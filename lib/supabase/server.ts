import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/env";

/**
 * Server-side Supabase client for Server Components, Server Actions,
 * and Route Handlers. Enforces user session + PostgreSQL Row Level Security.
 * Memoized per server request via React `cache()` so multiple calls within
 * a single render share one client instance without leaking across users.
 */
export const createSupabaseServerClient = cache(async () => {
  const { url, publishableKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Called from a Server Component where cookie mutation is disallowed.
          // Session refresh is handled in `proxy.ts`.
        }
      },
    },
  });
});

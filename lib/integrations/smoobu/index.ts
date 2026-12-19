import "server-only";

import { isSmoobuConfigured } from "@/lib/env";

/**
 * Smoobu integration boundary (Phase 5).
 *
 * Authentication model: HMAC-SHA256 using `SMOOBU_API_KEY` + `SMOOBU_API_SECRET`.
 * Base URL: `https://login.smoobu.com/api`
 *
 * No live network calls are made during Phase 0–1.
 */
export function getSmoobuIntegrationStatus() {
  return {
    configured: isSmoobuConfigured(),
    mode: "read_only_mirror_planned" as const,
    baseUrl: "https://login.smoobu.com/api",
  };
}

import { NextResponse } from "next/server";
import { getCronSecret, isSmoobuConfigured } from "@/lib/env";

/**
 * Constant-time string comparison using Web APIs (Cloudflare Workers compatible).
 */
function timingSafeEqualString(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i++) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

/**
 * Scheduled Smoobu reconciliation endpoint invoked by Cloudflare Cron Triggers.
 * Safely rejects unauthorized calls and skips execution during Phase 1.
 */
export async function POST(request: Request) {
  const cronSecret = getCronSecret();
  if (!cronSecret) {
    return NextResponse.json(
      { ok: false, error: "cron_secret_not_configured" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${cronSecret}`;
  if (!timingSafeEqualString(authHeader, expected)) {
    return NextResponse.json(
      { ok: false, error: "unauthorized" },
      { status: 401 }
    );
  }

  if (!isSmoobuConfigured()) {
    return NextResponse.json(
      {
        ok: true,
        status: "skipped",
        reason: "smoobu_not_configured",
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  }

  // Phase 5 will plug in the Smoobu reconciliation service + concurrency lock.
  return NextResponse.json(
    {
      ok: true,
      status: "skipped",
      reason: "sync_engine_scheduled_for_phase_5",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}

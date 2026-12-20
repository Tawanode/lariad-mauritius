import { NextResponse } from "next/server";
import { getCronSecret, isSmoobuConfigured } from "@/lib/env";
import { runReservationSync } from "@/lib/integrations/smoobu/sync-service";

function timingSafeEqualString(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) return false;
  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

/**
 * Scheduled Smoobu reconciliation endpoint invoked by Cloudflare Cron Triggers.
 * Safely skips when CRON_SECRET, Smoobu credentials, or sync_enabled are not active.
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

  try {
    const summary = await runReservationSync({
      triggerType: "scheduled",
      useServiceRole: true,
    });
    return NextResponse.json(
      {
        ok: summary.status !== "failed",
        ...summary,
        timestamp: new Date().toISOString(),
      },
      { status: summary.status === "failed" ? 502 : 200 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: "scheduled_sync_failed" },
      { status: 500 }
    );
  }
}
